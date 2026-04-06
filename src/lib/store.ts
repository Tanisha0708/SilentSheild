// src/lib/store.ts
// Central in-memory state for the emergency system.
// Uses a simple pub-sub so any component can subscribe.

export type TriggerType = 'FALL' | 'SHAKE' | 'VOICE' | 'PANIC' | 'TEST'
export type SystemStatus = 'idle' | 'countdown' | 'sending' | 'sent' | 'cancelled'

export interface Contact {
  id:   string
  name: string
  phone: string
  relation: string
  primary: boolean
}

export interface EmergencyEvent {
  id:        string
  trigger:   TriggerType
  timestamp: number
  lat:       number | null
  lng:       number | null
  sent:      boolean
  cancelled: boolean
}

export interface AppStore {
  // System
  status:         SystemStatus
  countdown:      number
  lastTrigger:    TriggerType | null
  isMonitoring:   boolean

  // Sensors
  fallEnabled:    boolean
  shakeEnabled:   boolean
  voiceEnabled:   boolean

  // Data
  contacts:       Contact[]
  events:         EmergencyEvent[]

  // Location
  lat:            number | null
  lng:            number | null
  locationAge:    number    // ms since last fix

  // Sensor readings (for live display)
  accelMag:       number    // current acceleration magnitude
  confidence:     number    // fall confidence 0-100
  shakeCount:     number    // shakes in current window

  // Settings
  fallThreshold:  number    // m/s²
  shakeThreshold: number    // m/s²
  shakeRequired:  number    // shakes needed
  countdownSecs:  number

  // Hospital demo mode
  hospitalAlerts: boolean
  demoMode:       boolean
}

const DEFAULT_STATE: AppStore = {
  status:         'idle',
  countdown:      10,
  lastTrigger:    null,
  isMonitoring:   false,
  fallEnabled:    true,
  shakeEnabled:   true,
  voiceEnabled:   true,
  contacts:       [],
  events:         [],
  lat:            null,
  lng:            null,
  locationAge:    0,
  accelMag:       9.8,
  confidence:     0,
  shakeCount:     0,
  fallThreshold:  22,
  shakeThreshold: 18,
  shakeRequired:  4,
  countdownSecs:  10,
  hospitalAlerts: true,
  demoMode:       true,
}

type Listener = (state: AppStore) => void

class Store {
  private state: AppStore = { ...DEFAULT_STATE }
  private listeners = new Set<Listener>()

  get(): AppStore { return this.state }

  set(patch: Partial<AppStore>) {
    this.state = { ...this.state, ...patch }
    this.listeners.forEach(l => l(this.state))
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }
}

export const store = new Store()

// ── Helpers ──────────────────────────────────────────────────
export function mapsUrl(lat: number, lng: number) {
  return `https://maps.google.com/?q=${lat},${lng}`
}

export function smsBody(lat: number | null, lng: number | null): string {
  const loc = lat && lng
    ? `${mapsUrl(lat, lng)} (${lat.toFixed(5)},${lng.toFixed(5)})`
    : 'Location unavailable'
  return `🚨 Emergency! I need immediate help. My location: ${loc}`
}

export function hospitalSmsBody(lat: number | null, lng: number | null): string {
  const loc = lat && lng
    ? `${mapsUrl(lat, lng)}`
    : 'Location unavailable'
  return `🚨 Emergency Alert! A person may be injured and needs immediate assistance. Location: ${loc}`
}

// Load contacts from localStorage
export function loadContacts(): Contact[] {
  if (typeof window === 'undefined') return []
  try {
    return JSON.parse(localStorage.getItem('eha_contacts') || '[]')
  } catch { return [] }
}

export function saveContacts(contacts: Contact[]) {
  if (typeof window === 'undefined') return
  localStorage.setItem('eha_contacts', JSON.stringify(contacts))
}

export function loadSettings(): Partial<AppStore> {
  if (typeof window === 'undefined') return {}
  try {
    return JSON.parse(localStorage.getItem('eha_settings') || '{}')
  } catch { return {} }
}

export function saveSettings(s: Partial<AppStore>) {
  if (typeof window === 'undefined') return
  localStorage.setItem('eha_settings', JSON.stringify(s))
}

export function loadEvents(): EmergencyEvent[] {
  if (typeof window === 'undefined') return []
  try {
    return JSON.parse(localStorage.getItem('eha_events') || '[]')
  } catch { return [] }
}

export function saveEvents(events: EmergencyEvent[]) {
  if (typeof window === 'undefined') return
  localStorage.setItem('eha_events', JSON.stringify(events.slice(0, 30)))
}
