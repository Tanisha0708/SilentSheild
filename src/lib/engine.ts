// src/lib/engine.ts
// The Emergency Detection Engine.
// Runs entirely in the browser — no server needed.
//
// Uses:
//   DeviceMotionEvent → fall + shake detection
//   SpeechRecognition → voice keyword detection
//   Geolocation API   → GPS
//   Web Notifications → lock-screen alerts
//   tel: / sms: links → emergency contacts
//   TTS (speechSynthesis) → audio feedback

import {
  store, TriggerType, smsBody, hospitalSmsBody,
  loadContacts, loadEvents, saveEvents,
  type EmergencyEvent,
} from './store'

// ═══════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════

const DEMO_HOSPITALS = [
  { name: 'City General Hospital',   phone: '+911800123456' },
  { name: 'Apollo Medical Center',   phone: '+911800234567' },
  { name: 'Sunrise Emergency Clinic',phone: '+911800345678' },
]

// ═══════════════════════════════════════════════════════════════
// GLOBAL ENGINE STATE  (module-level, not React state)
// ═══════════════════════════════════════════════════════════════

let motionListener:    ((e: DeviceMotionEvent) => void) | null = null
let speechRecognizer:  SpeechRecognition | null = null
let locationWatchId:   number | null = null
let countdownTimer:    ReturnType<typeof setInterval> | null = null
let inactivityTimer:   ReturnType<typeof setTimeout>  | null = null
let shakeWindow:       ReturnType<typeof setTimeout>  | null = null
let isAlertPending    = false
let isAlertSent       = false

// Fall-detection phase tracking
let phase1_accel      = false   // high-g spike seen
let phase1_time       = 0       // when spike happened
let phase2_orient     = false   // orientation changed
let phase3_still      = false   // post-fall stillness
let totalRotation     = 0       // gyro accumulator
let shakeCountLocal   = 0       // shakes in current 2.5s window
let accelHistory:       number[] = []  // rolling window for stillness check

// ═══════════════════════════════════════════════════════════════
// START / STOP
// ═══════════════════════════════════════════════════════════════

export async function startEngine() {
  if (store.get().isMonitoring) return

  // Load persisted data
  const contacts = loadContacts()
  const events   = loadEvents()
  store.set({ contacts, events, isMonitoring: true })

  await requestNotificationPermission()
  startLocationTracking()
  startMotionDetection()
  startVoiceDetection()

  tts('Emergency monitoring started. Stay safe.')
}

export function stopEngine() {
  stopMotionDetection()
  stopVoiceDetection()
  stopLocationTracking()
  cancelCountdown()
  store.set({ isMonitoring: false })
}

// ═══════════════════════════════════════════════════════════════
// LOCATION
// ═══════════════════════════════════════════════════════════════

function startLocationTracking() {
  if (!navigator.geolocation) return

  const opts: PositionOptions = {
    enableHighAccuracy: true,
    maximumAge: 15_000,
    timeout: 10_000,
  }

  // Immediate one-shot
  navigator.geolocation.getCurrentPosition(
    pos => store.set({ lat: pos.coords.latitude, lng: pos.coords.longitude, locationAge: 0 }),
    () => {},
    opts
  )

  // Continuous watch
  locationWatchId = navigator.geolocation.watchPosition(
    pos => store.set({
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      locationAge: 0,
    }),
    () => {},
    opts
  )
}

function stopLocationTracking() {
  if (locationWatchId !== null) {
    navigator.geolocation.clearWatch(locationWatchId)
    locationWatchId = null
  }
}

// ═══════════════════════════════════════════════════════════════
// MOTION (Fall + Shake)
// ═══════════════════════════════════════════════════════════════

export async function requestMotionPermission(): Promise<boolean> {
  // iOS 13+ requires explicit permission
  if (typeof (DeviceMotionEvent as any).requestPermission === 'function') {
    const result = await (DeviceMotionEvent as any).requestPermission()
    return result === 'granted'
  }
  return true // Android: permission implicit
}

function startMotionDetection() {
  motionListener = handleMotion
  window.addEventListener('devicemotion', motionListener, { passive: true })
}

function stopMotionDetection() {
  if (motionListener) {
    window.removeEventListener('devicemotion', motionListener)
    motionListener = null
  }
}

function handleMotion(e: DeviceMotionEvent) {
  const acc = e.accelerationIncludingGravity
  if (!acc || acc.x === null) return

  const x   = acc.x ?? 0
  const y   = acc.y ?? 0
  const z   = acc.z ?? 0
  const mag = Math.sqrt(x*x + y*y + z*z)

  // Update live display
  store.set({ accelMag: mag })

  // Rolling window for stillness
  accelHistory.push(mag)
  if (accelHistory.length > 30) accelHistory.shift()

  const s = store.get()
  if (!s.fallEnabled && !s.shakeEnabled) return
  if (isAlertPending || isAlertSent) return

  // ── Shake detection ──────────────────────────
  if (s.shakeEnabled && mag > s.shakeThreshold) {
    shakeCountLocal++
    store.set({ shakeCount: shakeCountLocal })

    if (!shakeWindow) {
      shakeWindow = setTimeout(() => {
        shakeCountLocal = 0
        store.set({ shakeCount: 0 })
        shakeWindow = null
      }, 2500)
    }

    if (shakeCountLocal >= s.shakeRequired) {
      shakeCountLocal = 0
      store.set({ shakeCount: 0 })
      clearTimeout(shakeWindow!); shakeWindow = null
      triggerEmergency('SHAKE', true)
      return
    }
  }

  // ── Fall detection ───────────────────────────
  if (!s.fallEnabled) return

  // Phase 1: Impact spike
  if (!phase1_accel && mag > s.fallThreshold) {
    const spikeDuration = Date.now() - phase1_time
    // Reject phone drops: spike appeared and disappeared too fast
    if (phase1_time > 0 && spikeDuration < 300) {
      resetFallState(); return
    }
    phase1_accel = true
    phase1_time  = Date.now()
    totalRotation = 0
    store.set({ confidence: 30 })
    return
  }

  // Phase 2: Orientation change (use rotation rate if available)
  if (phase1_accel && !phase2_orient && e.rotationRate) {
    const rot = e.rotationRate
    const rv  = Math.abs(rot.alpha??0) + Math.abs(rot.beta??0) + Math.abs(rot.gamma??0)
    totalRotation += rv * (e.interval / 1000)

    if (totalRotation > 120) {   // degrees accumulated
      phase2_orient = true
      store.set({ confidence: 60 })
    }
  }

  // Phase 3: Post-fall stillness
  if (phase1_accel && phase2_orient && !phase3_still) {
    const timeSinceFall = Date.now() - phase1_time
    if (timeSinceFall > 1500) {
      const avgAccel = accelHistory.reduce((a,b) => a+b, 0) / accelHistory.length
      if (avgAccel < 11) {   // ~gravity only = lying still
        phase3_still = true
        store.set({ confidence: 90 })

        // Confirmed fall!
        if (!isAlertPending && !isAlertSent) {
          triggerEmergency('FALL', false)
        }
      }
    }
  }

  // Stale-state reset: if phase1 but no phase2 after 8s
  if (phase1_accel && !phase2_orient && Date.now() - phase1_time > 8000) {
    resetFallState()
  }
}

function resetFallState() {
  phase1_accel  = false
  phase2_orient = false
  phase3_still  = false
  phase1_time   = 0
  totalRotation = 0
  accelHistory  = []
  store.set({ confidence: 0 })
}

// User moved device during countdown → cancel
export function onUserMovement() {
  if (isAlertPending) {
    cancelCountdown()
  }
}

// ═══════════════════════════════════════════════════════════════
// VOICE TRIGGER
// ═══════════════════════════════════════════════════════════════

const EMERGENCY_WORDS = ['help','emergency','sos','danger','save me','call ambulance','bachao','madad']
const CANCEL_WORDS    = ['cancel','stop','okay','ok','fine','abort']

function startVoiceDetection() {
  const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
  if (!SR) return

  try {
    speechRecognizer = new SR()
    speechRecognizer!.continuous     = true
    speechRecognizer!.interimResults = true
    speechRecognizer!.lang           = 'en-IN'

    speechRecognizer!.onresult = (e: SpeechRecognitionEvent) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const text = e.results[i][0].transcript.toLowerCase().trim()

        if (CANCEL_WORDS.some(w => text.includes(w))) {
          if (isAlertPending) cancelCountdown()
          return
        }
        if (store.get().voiceEnabled && EMERGENCY_WORDS.some(w => text.includes(w))) {
          if (!isAlertPending && !isAlertSent) {
            triggerEmergency('VOICE', true)
          }
        }
      }
    }

    speechRecognizer!.onend = () => {
      if (store.get().isMonitoring && store.get().voiceEnabled) {
        // Restart after short delay
        setTimeout(() => {
          try { speechRecognizer?.start() } catch {}
        }, 500)
      }
    }

    speechRecognizer.start()
  } catch (err) {
    console.warn('Voice detection unavailable:', err)
  }
}

function stopVoiceDetection() {
  try { speechRecognizer?.abort() } catch {}
  speechRecognizer = null
}

// ═══════════════════════════════════════════════════════════════
// EMERGENCY TRIGGER & ALERT DISPATCH
// ═══════════════════════════════════════════════════════════════

export function triggerEmergency(trigger: TriggerType, immediate: boolean) {
  if (isAlertPending || isAlertSent) return

  isAlertPending = true
  resetFallState()

  store.set({
    status:      immediate ? 'sending' : 'countdown',
    lastTrigger: trigger,
    countdown:   store.get().countdownSecs,
  })

  // TTS announcement
  switch (trigger) {
    case 'FALL':  tts('Fall detected. Are you okay? Say cancel or press cancel to stop.'); break
    case 'SHAKE': tts('Emergency triggered by shake. Sending alert now.'); break
    case 'VOICE': tts('Voice emergency detected. Sending alert now.'); break
    case 'PANIC': tts('Panic button pressed. Sending emergency alert.'); break
    case 'TEST':  tts('Test alert triggered. Sending in 10 seconds.'); break
  }

  // Show browser notification (visible on lock screen if granted)
  showNotification(trigger)

  if (immediate) {
    // Shake / Voice → send right away
    setTimeout(() => dispatchAlert(trigger), 1200)
  } else {
    // Fall / Panic → countdown
    let remaining = store.get().countdownSecs
    countdownTimer = setInterval(() => {
      remaining--
      store.set({ countdown: remaining })

      if (remaining <= 4 && remaining > 0) {
        tts(`${remaining}`)
      }
      if (remaining <= 0) {
        clearInterval(countdownTimer!); countdownTimer = null
        if (isAlertPending) dispatchAlert(trigger)
      }
    }, 1000)
  }
}

export function cancelCountdown() {
  if (!isAlertPending) return
  clearInterval(countdownTimer!); countdownTimer = null
  clearTimeout(inactivityTimer!); inactivityTimer = null
  isAlertPending = false
  resetFallState()
  store.set({ status: 'cancelled', confidence: 0 })
  tts('Alert cancelled. Stay safe.')

  // Log cancellation
  logEvent(store.get().lastTrigger ?? 'TEST', true)

  setTimeout(() => store.set({ status: 'idle' }), 2500)
}

async function dispatchAlert(trigger: TriggerType) {
  isAlertPending = false
  isAlertSent    = true
  store.set({ status: 'sending' })
  tts('Sending emergency alert now.')

  const { lat, lng, contacts, demoMode, hospitalAlerts } = store.get()
  const body     = smsBody(lat, lng)
  const hospBody = hospitalSmsBody(lat, lng)

  // 1. Open SMS to each personal contact via sms: link
  //    (Browser can only open one at a time — we open sequentially)
  const activeContacts = contacts.filter(c => c.phone)
  if (activeContacts.length > 0) {
    sendSmsViaLink(activeContacts.map(c => c.phone), body)
  }

  // 2. Hospital alerts
  if (hospitalAlerts) {
    const hospPhones = DEMO_HOSPITALS.filter(h => h.phone).map(h => h.phone)
    setTimeout(() => sendSmsViaLink(hospPhones, hospBody), 2000)
  }

  // 3. Log event
  logEvent(trigger, false)

  // 4. Update UI
  store.set({ status: 'sent' })
  tts(`Alert sent successfully to ${activeContacts.length} contact${activeContacts.length !== 1 ? 's' : ''}.`)

  // Reset after 8 seconds
  setTimeout(() => {
    isAlertSent = false
    store.set({ status: 'idle' })
  }, 8000)
}

// Open an sms: deep link (works on iOS + Android browsers)
function sendSmsViaLink(phones: string[], body: string) {
  // On mobile, sms: opens the Messages app
  // We create and click a hidden <a> for each number
  phones.forEach((phone, idx) => {
    setTimeout(() => {
      const a = document.createElement('a')
      // iOS uses &body=, Android uses ?body=
      const sep = /iphone|ipad|ipod/i.test(navigator.userAgent) ? '&' : '?'
      a.href = `sms:${phone}${sep}body=${encodeURIComponent(body)}`
      a.style.display = 'none'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    }, idx * 800)
  })
}

// ═══════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════

function logEvent(trigger: TriggerType, cancelled: boolean) {
  const { lat, lng, events } = store.get()
  const ev: EmergencyEvent = {
    id:        crypto.randomUUID(),
    trigger,
    timestamp: Date.now(),
    lat, lng,
    sent:      !cancelled,
    cancelled,
  }
  const updated = [ev, ...events].slice(0, 30)
  store.set({ events: updated })
  saveEvents(updated)
}

async function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    await Notification.requestPermission()
  }
}

function showNotification(trigger: TriggerType) {
  if ('Notification' in window && Notification.permission === 'granted') {
    const titles: Record<TriggerType, string> = {
      FALL:  '🤕 Fall Detected — Alert in 10s',
      SHAKE: '📳 Shake SOS — Sending Alert',
      VOICE: '🎙️ Voice Emergency — Sending Alert',
      PANIC: '🆘 Panic Button — Sending Alert',
      TEST:  '🧪 Test Alert — 10s Countdown',
    }
    new Notification('🚨 Emergency Health', {
      body:    titles[trigger],
      icon:    '/icons/icon-192.png',
      badge:   '/icons/icon-192.png',
      vibrate: [200, 100, 200, 100, 600],
      tag:     'emergency',
    })
  }
}

export function tts(text: string) {
  if (!('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const utt  = new SpeechSynthesisUtterance(text)
  utt.lang   = 'en-IN'
  utt.rate   = 0.92
  utt.pitch  = 1
  utt.volume = 1
  window.speechSynthesis.speak(utt)
}
