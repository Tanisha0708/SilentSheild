'use client'
import { store } from '@/lib/store'

interface Props {
  accelMag:   number
  confidence: number
  shakeCount: number
  fallEnabled:boolean
  shakeEnabled:boolean
  voiceEnabled:boolean
  lat:        number | null
  lng:        number | null
  isMonitoring:boolean
}

function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = Math.min(100, (value / max) * 100)
  return (
    <div className="h-1.5 w-full rounded-full bg-rim overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-150"
        style={{ width: `${pct}%`, background: color }}
      />
    </div>
  )
}

interface TileProps {
  icon: string; label: string; value: string
  sub?: string; active: boolean; enabled: boolean
  bar?: { v: number; max: number; color: string }
}

function Tile({ icon, label, value, sub, active, enabled, bar }: TileProps) {
  return (
    <div className={`
      rounded-xl p-3 border transition-all duration-300
      ${active && enabled
        ? 'border-safe/30 bg-safe/5'
        : 'border-rim bg-card'
      }
    `}>
      <div className="flex items-start justify-between mb-2">
        <span className="text-lg">{icon}</span>
        <span className={`w-1.5 h-1.5 rounded-full mt-1 ${
          !enabled ? 'bg-ghost/30'
          : active  ? 'bg-safe animate-blink'
          : 'bg-muted'
        }`} />
      </div>
      <p className="text-white text-sm font-semibold leading-none">{value}</p>
      <p className="text-ghost text-xs mt-0.5 leading-none">{label}</p>
      {sub && <p className="text-dim text-xs mt-1 font-mono">{sub}</p>}
      {bar && <div className="mt-2"><Bar value={bar.v} max={bar.max} color={bar.color} /></div>}
    </div>
  )
}

export default function SensorGrid({ accelMag, confidence, shakeCount, fallEnabled, shakeEnabled, voiceEnabled, lat, lng, isMonitoring }: Props) {
  const threshold = store.get().fallThreshold

  return (
    <div className="rounded-2xl border border-rim bg-panel p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-white text-sm font-bold tracking-wider uppercase">Live Sensors</h3>
        <span className={`text-xs font-mono px-2 py-0.5 rounded-full border ${
          isMonitoring
            ? 'text-safe border-safe/30 bg-safe/5'
            : 'text-ghost border-ghost/20'
        }`}>
          {isMonitoring ? '◉ LIVE' : '○ OFF'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Tile
          icon="📉" label="Acceleration"
          value={`${accelMag.toFixed(1)} m/s²`}
          sub={accelMag > threshold ? '⚡ SPIKE' : 'normal'}
          active={accelMag > threshold}
          enabled={fallEnabled && isMonitoring}
          bar={{ v: accelMag, max: 40, color: accelMag > threshold ? '#E74C3C' : '#27AE60' }}
        />
        <Tile
          icon="🧠" label="Fall Confidence"
          value={`${confidence}%`}
          sub={confidence > 60 ? '⚠ HIGH' : 'safe'}
          active={confidence > 60}
          enabled={fallEnabled && isMonitoring}
          bar={{ v: confidence, max: 100, color: confidence > 70 ? '#E74C3C' : confidence > 40 ? '#F39C12' : '#27AE60' }}
        />
        <Tile
          icon="📳" label="Shake Count"
          value={`${shakeCount} / ${store.get().shakeRequired}`}
          sub={shakeCount > 0 ? 'shaking…' : 'still'}
          active={shakeCount > 0}
          enabled={shakeEnabled && isMonitoring}
          bar={{ v: shakeCount, max: store.get().shakeRequired, color: '#F39C12' }}
        />
        <Tile
          icon="📍" label="GPS"
          value={lat ? `${lat.toFixed(4)}` : 'No fix'}
          sub={lng ? `${lng.toFixed(4)}` : 'Waiting…'}
          active={lat !== null}
          enabled={isMonitoring}
        />
      </div>

      {/* Detection module row */}
      <div className="flex gap-2 mt-3">
        {[
          { key: 'fall',  icon: '🤕', label: 'Fall',  en: fallEnabled  },
          { key: 'shake', icon: '📳', label: 'Shake', en: shakeEnabled },
          { key: 'voice', icon: '🎙️', label: 'Voice', en: voiceEnabled },
          { key: 'gps',   icon: '📍', label: 'GPS',   en: lat !== null },
        ].map(m => (
          <div key={m.key}
            className={`flex-1 rounded-lg py-2 text-center border ${
              m.en && isMonitoring
                ? 'border-safe/25 bg-safe/5 text-safe'
                : 'border-rim text-ghost'
            }`}
          >
            <div className="text-base">{m.icon}</div>
            <div className="text-[10px] font-mono mt-0.5">{m.label}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
