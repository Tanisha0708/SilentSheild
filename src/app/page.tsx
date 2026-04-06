'use client'
import { useEffect, useState, useCallback } from 'react'
import { useStore } from '@/hooks/useStore'
import {
  startEngine, stopEngine, triggerEmergency,
  requestMotionPermission, tts,
} from '@/lib/engine'
import { store, loadContacts, loadEvents, loadSettings } from '@/lib/store'
import SOSButton    from '@/components/SOSButton'
import SensorGrid   from '@/components/SensorGrid'
import ContactsPanel from '@/components/ContactsPanel'
import SettingsPanel from '@/components/SettingsPanel'
import EventLog     from '@/components/EventLog'

type Tab = 'home' | 'contacts' | 'settings' | 'history'

export default function App() {
  const s = useStore()
  const [tab,      setTab]      = useState<Tab>('home')
  const [booted,   setBooted]   = useState(false)
  const [motionOk, setMotionOk] = useState(false)

  // ── Bootstrap: load persisted data ──
  useEffect(() => {
    const contacts = loadContacts()
    const events   = loadEvents()
    const settings = loadSettings()
    store.set({ contacts, events, ...settings })
    setBooted(true)
  }, [])

  // ── Request motion permission (iOS) and start engine ──
  const handleStart = useCallback(async () => {
    const ok = await requestMotionPermission()
    setMotionOk(ok)
    await startEngine()
  }, [])

  // ── Stop engine on unmount ──
  useEffect(() => () => { stopEngine() }, [])

  if (!booted) return (
    <div className="min-h-dvh bg-ink flex items-center justify-center">
      <div className="text-ghost font-mono text-sm animate-blink">Initialising…</div>
    </div>
  )

  return (
    <div className="min-h-dvh bg-ink flex flex-col max-w-md mx-auto">

      {/* ── Top bar ────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 bg-ink/95 backdrop-blur border-b border-rim px-4 pt-safe-top">
        <div className="flex items-center justify-between py-3">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-base
                ${s.isMonitoring ? 'bg-blood/20 border border-blood/40' : 'bg-rim border border-muted'}`}>
                🛡️
              </div>
              {s.isMonitoring && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-safe animate-blink" />
              )}
            </div>
            <div>
              <h1 className="text-white text-sm font-bold leading-none tracking-wide">
                EMERGENCY HEALTH
              </h1>
              <p className="text-ghost text-xs font-mono mt-0.5">
                {s.isMonitoring ? '◉ Monitoring active' : '○ Standby'}
              </p>
            </div>
          </div>

          {/* Toggle */}
          <button
            onClick={s.isMonitoring ? stopEngine : handleStart}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all duration-200 ${
              s.isMonitoring
                ? 'bg-safe/10 border-safe/40 text-safe'
                : 'bg-blood/10 border-blood/40 text-flare'
            }`}
          >
            {s.isMonitoring ? 'STOP' : 'START'}
          </button>
        </div>

        {/* Permission banner */}
        {!s.isMonitoring && (
          <div className="mb-3 px-3 py-2.5 rounded-xl bg-amber/5 border border-amber/20 text-center">
            <p className="text-amber text-xs font-mono">
              Tap START to enable fall/shake/voice detection
            </p>
          </div>
        )}
      </header>

      {/* ── Main scroll area ───────────────────────────────── */}
      <main className="flex-1 overflow-y-auto px-4 pb-24">

        {/* ════ HOME TAB ════ */}
        {tab === 'home' && (
          <div className="py-4 space-y-5 animate-fade-in">

            {/* SOS hero */}
            <div className="flex items-center justify-center py-6">
              <SOSButton
                status={s.status}
                trigger={s.lastTrigger}
                countdown={s.countdown}
              />
            </div>

            {/* Quick tip strip */}
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { icon: '📳', label: 'Shake 4×', sub: 'instant SOS' },
                { icon: '🎙️', label: 'Say "help"', sub: 'voice trigger' },
                { icon: '🤕', label: 'Fall', sub: '10s countdown' },
              ].map(tip => (
                <div key={tip.label} className="rounded-xl bg-card border border-rim p-2.5">
                  <div className="text-xl mb-1">{tip.icon}</div>
                  <p className="text-white text-xs font-semibold">{tip.label}</p>
                  <p className="text-ghost text-[10px] font-mono">{tip.sub}</p>
                </div>
              ))}
            </div>

            {/* Live sensor grid */}
            <SensorGrid
              accelMag={s.accelMag}
              confidence={s.confidence}
              shakeCount={s.shakeCount}
              fallEnabled={s.fallEnabled}
              shakeEnabled={s.shakeEnabled}
              voiceEnabled={s.voiceEnabled}
              lat={s.lat}
              lng={s.lng}
              isMonitoring={s.isMonitoring}
            />

            {/* GPS map link */}
            {s.lat && s.lng && (
              <a
                href={`https://maps.google.com/?q=${s.lat},${s.lng}`}
                target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-between p-4 rounded-xl bg-card border border-rim
                           hover:border-muted transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-ice/10 border border-ice/20 flex items-center justify-center text-lg">
                    📍
                  </div>
                  <div>
                    <p className="text-white text-sm font-semibold">Current Location</p>
                    <p className="text-ghost text-xs font-mono">
                      {s.lat.toFixed(5)}, {s.lng.toFixed(5)}
                    </p>
                  </div>
                </div>
                <span className="text-ice text-xs font-mono">Open ↗</span>
              </a>
            )}

            {/* Test button */}
            <button
              onClick={() => triggerEmergency('TEST', false)}
              disabled={!s.isMonitoring || s.status !== 'idle'}
              className="w-full py-3 rounded-xl border border-dashed border-muted text-dim text-sm
                         hover:border-amber/40 hover:text-amber disabled:opacity-30 disabled:cursor-not-allowed
                         transition-all font-mono"
            >
              🧪 Simulate Test Alert (10s countdown)
            </button>
          </div>
        )}

        {/* ════ CONTACTS TAB ════ */}
        {tab === 'contacts' && (
          <div className="py-4 animate-fade-in">
            <ContactsPanel />
          </div>
        )}

        {/* ════ SETTINGS TAB ════ */}
        {tab === 'settings' && (
          <div className="py-4 animate-fade-in">
            <SettingsPanel />
          </div>
        )}

        {/* ════ HISTORY TAB ════ */}
        {tab === 'history' && (
          <div className="py-4 space-y-4 animate-fade-in">
            {/* Stats */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Total',     value: s.events.length,                             color: 'text-white' },
                { label: 'Sent',      value: s.events.filter(e => e.sent).length,         color: 'text-safe' },
                { label: 'Cancelled', value: s.events.filter(e => e.cancelled).length,    color: 'text-ghost' },
              ].map(stat => (
                <div key={stat.label} className="rounded-xl bg-card border border-rim p-3 text-center">
                  <p className={`text-2xl font-black font-mono ${stat.color}`}>{stat.value}</p>
                  <p className="text-ghost text-xs mt-1">{stat.label}</p>
                </div>
              ))}
            </div>
            <EventLog events={s.events} />
          </div>
        )}
      </main>

      {/* ── Bottom nav ─────────────────────────────────────── */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md
                      bg-panel/95 backdrop-blur border-t border-rim pb-safe-bottom z-50">
        <div className="flex">
          {([
            { key: 'home',     icon: '🏠', label: 'Home' },
            { key: 'contacts', icon: '👥', label: 'Contacts' },
            { key: 'settings', icon: '⚙️', label: 'Settings' },
            { key: 'history',  icon: '📋', label: 'History' },
          ] as { key: Tab; icon: string; label: string }[]).map(item => (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              className={`flex-1 flex flex-col items-center gap-1 py-3 transition-all duration-200 ${
                tab === item.key ? 'text-flare' : 'text-ghost hover:text-dim'
              }`}
            >
              <span className="text-lg leading-none">{item.icon}</span>
              <span className="text-[10px] font-mono tracking-wide">{item.label}</span>
              {tab === item.key && (
                <span className="absolute bottom-0 w-8 h-0.5 bg-flare rounded-t-full" />
              )}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
