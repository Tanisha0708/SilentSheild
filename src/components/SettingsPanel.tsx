'use client'
import { store, saveSettings } from '@/lib/store'
import { useStore } from '@/hooks/useStore'

function Toggle({ label, sub, checked, onChange }: {
  label: string; sub?: string; checked: boolean; onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-rim last:border-0">
      <div>
        <p className="text-white text-sm font-medium">{label}</p>
        {sub && <p className="text-ghost text-xs mt-0.5 font-mono">{sub}</p>}
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`w-12 h-6 rounded-full relative transition-all duration-300 border ${
          checked ? 'bg-safe border-safe/50' : 'bg-muted border-rim'
        }`}
      >
        <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all duration-300 ${
          checked ? 'left-6' : 'left-0.5'
        }`} />
      </button>
    </div>
  )
}

function Slider({ label, value, min, max, step, onChange, unit }: {
  label: string; value: number; min: number; max: number; step: number
  onChange: (v: number) => void; unit: string
}) {
  return (
    <div className="py-3 border-b border-rim last:border-0">
      <div className="flex justify-between mb-2">
        <p className="text-white text-sm font-medium">{label}</p>
        <span className="text-flare text-sm font-mono font-bold">{value}{unit}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full accent-flare h-1.5 rounded-full"
      />
      <div className="flex justify-between mt-1">
        <span className="text-ghost text-xs font-mono">{min}{unit}</span>
        <span className="text-ghost text-xs font-mono">{max}{unit}</span>
      </div>
    </div>
  )
}

export default function SettingsPanel() {
  const s = useStore()

  function update<K extends keyof typeof s>(key: K, value: (typeof s)[K]) {
    store.set({ [key]: value } as any)
    saveSettings({
      fallEnabled: s.fallEnabled,
      shakeEnabled: s.shakeEnabled,
      voiceEnabled: s.voiceEnabled,
      fallThreshold: s.fallThreshold,
      shakeThreshold: s.shakeThreshold,
      shakeRequired: s.shakeRequired,
      countdownSecs: s.countdownSecs,
      hospitalAlerts: s.hospitalAlerts,
      demoMode: s.demoMode,
      [key]: value,
    })
  }

  return (
    <div className="space-y-4">
      {/* Detection toggles */}
      <div className="rounded-2xl border border-rim bg-panel p-4">
        <h3 className="text-white text-sm font-bold tracking-wider uppercase mb-1">Detection Features</h3>
        <Toggle label="🤕 Fall Detection"   sub="3-phase accelerometer validation" checked={s.fallEnabled}   onChange={v => update('fallEnabled', v)} />
        <Toggle label="🎙️ Voice Trigger"   sub={`Keywords: help, SOS, emergency`} checked={s.voiceEnabled}  onChange={v => update('voiceEnabled', v)} />
        <Toggle label="📳 Shake SOS"        sub="Rapid shaking bypasses countdown"  checked={s.shakeEnabled} onChange={v => update('shakeEnabled', v)} />
      </div>

      {/* Sensitivity */}
      <div className="rounded-2xl border border-rim bg-panel p-4">
        <h3 className="text-white text-sm font-bold tracking-wider uppercase mb-1">Sensitivity</h3>
        <Slider label="Fall Threshold"  value={s.fallThreshold}  min={15} max={35} step={1} unit=" m/s²" onChange={v => update('fallThreshold', v)} />
        <Slider label="Shake Threshold" value={s.shakeThreshold} min={10} max={30} step={1} unit=" m/s²" onChange={v => update('shakeThreshold', v)} />
        <Slider label="Shakes Required" value={s.shakeRequired}  min={2}  max={8}  step={1} unit="×"     onChange={v => update('shakeRequired', v)} />
        <Slider label="Countdown Timer" value={s.countdownSecs}  min={5}  max={30} step={5} unit="s"     onChange={v => update('countdownSecs', v)} />
      </div>

      {/* Hospital alerts */}
      <div className="rounded-2xl border border-rim bg-panel p-4">
        <h3 className="text-white text-sm font-bold tracking-wider uppercase mb-1">Hospital Alerts</h3>
        <Toggle label="🏥 Hospital SMS Alerts" sub="Sends SOS to nearby hospitals"    checked={s.hospitalAlerts} onChange={v => update('hospitalAlerts', v)} />
        <Toggle label="🧪 Demo Mode"           sub="Uses test numbers (no real calls)" checked={s.demoMode}      onChange={v => update('demoMode', v)} />
      </div>
    </div>
  )
}
