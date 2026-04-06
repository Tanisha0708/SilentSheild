'use client'
import { triggerEmergency, cancelCountdown } from '@/lib/engine'
import type { SystemStatus, TriggerType } from '@/lib/store'

interface Props {
  status:   SystemStatus
  trigger:  TriggerType | null
  countdown:number
}

const TRIGGER_LABEL: Record<TriggerType, string> = {
  FALL:  '🤕 Fall Detected',
  SHAKE: '📳 Shake SOS',
  VOICE: '🎙️ Voice Trigger',
  PANIC: '🆘 Panic Button',
  TEST:  '🧪 Test Alert',
}

export default function SOSButton({ status, trigger, countdown }: Props) {
  const isActive = status === 'countdown' || status === 'sending'

  // Countdown ring math
  const R = 88, C = 2 * Math.PI * R
  const pct = status === 'countdown' ? countdown / 10 : 0
  const dash = C * pct

  if (status === 'countdown') {
    return (
      <div className="flex flex-col items-center gap-5">
        {/* Countdown circle */}
        <div className="relative w-52 h-52 flex items-center justify-center">
          {/* Animated rings behind */}
          <div className="absolute inset-0 rounded-full border border-flare/20 animate-ring-pulse" />
          <div className="absolute inset-4 rounded-full border border-flare/10 animate-ring-pulse [animation-delay:0.4s]" />

          {/* SVG ring */}
          <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 200 200">
            {/* Track */}
            <circle cx="100" cy="100" r={R} fill="none" stroke="#1E2533" strokeWidth="6" />
            {/* Progress */}
            <circle
              cx="100" cy="100" r={R}
              fill="none"
              stroke="#E74C3C"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C - dash}
              className="transition-all duration-1000"
            />
          </svg>

          {/* Center */}
          <div className="relative z-10 text-center">
            <div className="text-6xl font-display font-black text-white leading-none tabular-nums">
              {countdown}
            </div>
            <div className="text-flare text-xs font-mono tracking-widest mt-1 uppercase">
              seconds
            </div>
          </div>
        </div>

        {/* Trigger label */}
        {trigger && (
          <div className="text-center">
            <p className="text-amber text-sm font-semibold">{TRIGGER_LABEL[trigger]}</p>
            <p className="text-ghost text-xs font-mono mt-0.5">Alert dispatching unless cancelled</p>
          </div>
        )}

        {/* Cancel button */}
        <button
          onClick={cancelCountdown}
          className="w-full max-w-xs py-5 rounded-2xl bg-safe text-white font-black text-xl
                     tracking-wider active:scale-95 transition-transform duration-100
                     shadow-[0_0_40px_rgba(39,174,96,0.3)]
                     border border-lime/40"
        >
          ✋ I'M OKAY — CANCEL
        </button>
        <p className="text-ghost text-xs font-mono">or say "cancel"</p>
      </div>
    )
  }

  if (status === 'sending') {
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="w-52 h-52 rounded-full border-2 border-flare/30 flex items-center justify-center
                        bg-flare/5 relative overflow-hidden">
          {/* Scan line */}
          <div className="absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-flare/60 to-transparent animate-scan" />
          <div className="text-center z-10">
            <div className="text-4xl mb-2">📡</div>
            <div className="text-flare text-sm font-mono animate-blink">DISPATCHING</div>
          </div>
        </div>
        <p className="text-flare font-semibold tracking-wide">Sending emergency alerts…</p>
      </div>
    )
  }

  if (status === 'sent') {
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="w-52 h-52 rounded-full border-2 border-safe/50 flex items-center justify-center
                        bg-safe/5 shadow-[0_0_60px_rgba(39,174,96,0.15)]">
          <div className="text-center">
            <div className="text-5xl mb-2">✅</div>
            <div className="text-safe text-sm font-mono">ALERT SENT</div>
          </div>
        </div>
        <p className="text-safe font-semibold">Help is on the way</p>
        <p className="text-ghost text-xs font-mono">SMS dispatched to all contacts</p>
      </div>
    )
  }

  if (status === 'cancelled') {
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="w-52 h-52 rounded-full border border-ghost/30 flex items-center justify-center">
          <div className="text-center">
            <div className="text-5xl mb-2">✔️</div>
            <div className="text-dim text-sm font-mono">CANCELLED</div>
          </div>
        </div>
        <p className="text-dim font-medium">Alert cancelled — stay safe</p>
      </div>
    )
  }

  // ── Idle state: main SOS button ──
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative">
        {/* Outer pulse rings */}
        <div className="absolute inset-0 rounded-full bg-blood/10 animate-ring-pulse scale-110" />
        <div className="absolute inset-0 rounded-full bg-blood/5  animate-ring-pulse scale-125 [animation-delay:0.7s]" />

        {/* Main button */}
        <button
          onClick={() => triggerEmergency('PANIC', false)}
          className="relative w-52 h-52 rounded-full
                     bg-gradient-to-br from-blood via-flare to-blood
                     text-white font-black font-display
                     flex flex-col items-center justify-center gap-1
                     animate-sos-beat
                     border-4 border-flare/60
                     shadow-[0_0_80px_rgba(192,57,43,0.5),inset_0_2px_0_rgba(255,255,255,0.15)]
                     active:scale-95 transition-transform duration-100
                     select-none"
          aria-label="Emergency SOS Button"
        >
          <span className="text-5xl leading-none">🆘</span>
          <span className="text-2xl tracking-[0.2em]">SOS</span>
        </button>
      </div>

      <p className="text-ghost text-xs font-mono tracking-widest text-center">
        PRESS FOR EMERGENCY · SHAKE 4× · SAY "HELP"
      </p>
    </div>
  )
}
