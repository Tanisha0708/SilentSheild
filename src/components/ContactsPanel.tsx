'use client'
import { useState } from 'react'
import { store, saveContacts, type Contact } from '@/lib/store'
import { useStore } from '@/hooks/useStore'

export default function ContactsPanel() {
  const { contacts } = useStore()
  const [adding, setAdding] = useState(false)
  const [form, setForm]     = useState({ name: '', phone: '', relation: '' })

  function add() {
    if (!form.name.trim() || !form.phone.trim()) return
    const next: Contact = {
      id:      crypto.randomUUID(),
      name:    form.name.trim(),
      phone:   form.phone.trim(),
      relation:form.relation.trim() || 'Contact',
      primary: contacts.length === 0,
    }
    const updated = [...contacts, next]
    store.set({ contacts: updated })
    saveContacts(updated)
    setForm({ name: '', phone: '', relation: '' })
    setAdding(false)
  }

  function remove(id: string) {
    const updated = contacts.filter(c => c.id !== id)
    store.set({ contacts: updated })
    saveContacts(updated)
  }

  function call(phone: string) {
    window.location.href = `tel:${phone}`
  }

  return (
    <div className="rounded-2xl border border-rim bg-panel p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-white text-sm font-bold tracking-wider uppercase">Emergency Contacts</h3>
        <span className={`text-xs font-mono px-2 py-0.5 rounded-full border ${
          contacts.length === 0
            ? 'text-flare border-flare/30 bg-flare/5'
            : 'text-safe border-safe/30 bg-safe/5'
        }`}>
          {contacts.length} added
        </span>
      </div>

      {contacts.length === 0 && !adding && (
        <div className="text-center py-6 border border-dashed border-rim rounded-xl">
          <p className="text-dim text-sm">No contacts yet</p>
          <p className="text-ghost text-xs mt-1 font-mono">Add someone to notify in emergencies</p>
        </div>
      )}

      {/* Contact list */}
      <div className="space-y-2">
        {contacts.map(c => (
          <div key={c.id}
            className="flex items-center gap-3 p-3 rounded-xl bg-card border border-rim
                       hover:border-muted transition-colors"
          >
            <div className="w-9 h-9 rounded-full bg-rim flex items-center justify-center
                            text-sm font-bold text-white shrink-0">
              {c.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-white text-sm font-semibold truncate">{c.name}</p>
                {c.primary && <span className="text-gold text-xs">★</span>}
              </div>
              <p className="text-ghost text-xs font-mono truncate">{c.phone}</p>
              <p className="text-dim text-xs truncate">{c.relation}</p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => call(c.phone)}
                className="p-2 rounded-lg bg-safe/10 text-safe hover:bg-safe/20 transition-colors text-sm"
                title="Call now"
              >📞</button>
              <button
                onClick={() => remove(c.id)}
                className="p-2 rounded-lg bg-blood/10 text-flare hover:bg-blood/20 transition-colors text-sm"
                title="Remove"
              >✕</button>
            </div>
          </div>
        ))}
      </div>

      {/* Add form */}
      {adding ? (
        <div className="space-y-2 border border-rim rounded-xl p-3 bg-card">
          <p className="text-white text-xs font-semibold uppercase tracking-wider mb-2">New Contact</p>
          {[
            { key: 'name',    placeholder: 'Full name',              type: 'text' },
            { key: 'phone',   placeholder: '+91 XXXXX XXXXX',        type: 'tel'  },
            { key: 'relation',placeholder: 'Relationship (Family…)', type: 'text' },
          ].map(f => (
            <input
              key={f.key}
              type={f.type}
              placeholder={f.placeholder}
              value={(form as any)[f.key]}
              onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
              className="w-full bg-rim border border-muted rounded-lg px-3 py-2.5 text-white text-sm
                         placeholder:text-ghost focus:outline-none focus:border-flare/50 font-mono"
            />
          ))}
          <div className="flex gap-2 pt-1">
            <button onClick={add}
              className="flex-1 py-2.5 rounded-lg bg-flare text-white font-bold text-sm
                         hover:bg-blood transition-colors active:scale-95">
              Add Contact
            </button>
            <button onClick={() => setAdding(false)}
              className="px-4 py-2.5 rounded-lg border border-rim text-ghost text-sm hover:text-white transition-colors">
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setAdding(true)}
          className="w-full py-3 rounded-xl border border-dashed border-muted text-dim text-sm
                     hover:border-flare/50 hover:text-flare transition-all duration-200 font-mono"
        >
          + Add Emergency Contact
        </button>
      )}
    </div>
  )
}
