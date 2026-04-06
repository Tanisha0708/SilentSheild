// src/hooks/useStore.ts
'use client'
import { useState, useEffect } from 'react'
import { store, type AppStore } from '@/lib/store'

export function useStore(): AppStore {
  const [state, setState] = useState<AppStore>(store.get())
  useEffect(() => store.subscribe(setState), [])
  return state
}
