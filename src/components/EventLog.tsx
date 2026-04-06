'use client'
import type { EmergencyEvent, TriggerType } from '@/lib/store'

const META: Record<TriggerType, { icon: string; label: string }> = {
  FALL:  { icon: '🤕', label: 'Fall Detected' },
  SHAKE: { icon: '📳', label: 'Shake SOS' },
  VOICE: { icon: '🎙️', label: 'Voice Trigger' },
  PANIC: { icon: '🆘', label: 'Panic Button' },
  TEST:  { icon: '🧪', label: 'Test Alert' },
}

function timeAgo(ts: number) {
  const d = Date.now() - ts
  if (d < 60_000) return `${Math.round(d/1000)}s ago`
  if (d < 3_600_000) return `${Math.round(d/60_000)}m ago`
  if (d < 86_400_000) return `${Math.round(d/3_600_000)}h ago`
  return `${Math.round(d/86_400_000)}d ago`
}

export default function EventLog({ events }: { events: EmergencyEvent[] }) {
  return (
    <div className="rounded-2xl border border-rim bg-panel p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-white text-sm font-bold tracking-wider uppercase">Event History</h3>
        <span className="text-ghost text-xs font-mono">{events.length} events</span>
      </div>

      {events.length === 0 ? (
        <div className="text-center py-6 border border-dashed border-rim rounded-xl">
          <p className="text-dim text-sm">No events recorded yet</p>
          <p className="text-ghost text-xs mt-1 font-mono">Trigger an alert to see history</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {events.map(ev => {
            const m = META[ev.trigger]
            return (
              <div key={ev.id}
                className="flex items-center gap-3 p-3 rounded-xl bg-card border border-rim">
                <span className="text-xl shrink-0">{m.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium">{m.label}</p>
                  <p className="text-ghost text-xs font-mono">
                    {ev.lat ? `${ev.lat.toFixed(4)}, ${ev.lng?.toFixed(4)}` : 'No GPS'}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className={`block text-xs px-2 py-0.5 rounded-full font-mono border ${
                    ev.cancelled
                      ? 'text-ghost border-ghost/20 bg-ghost/5'
                      : 'text-safe border-safe/20 bg-safe/5'
                  }`}>
                    {ev.cancelled ? 'CANCELLED' : 'SENT'}
                  </span>
                  <span className="block text-ghost text-xs mt-1">{timeAgo(ev.timestamp)}</span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
