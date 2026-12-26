// Soft sounds made in the browser, so there are no files to load. Silent unless the reader turned them on.

import { getAppearance } from '@/appearance/appearanceStore'

export type Sound = 'open' | 'floor' | 'had' | 'again'

interface Tone {
  from: number
  to?: number
  at: number
  length: number
  volume: number
  type?: OscillatorType
}

const SOUNDS: Record<Sound, Tone[]> = {
  open: [{ from: 520, at: 0, length: 0.09, volume: 0.07, type: 'triangle' }],
  floor: [
    { from: 150, to: 55, at: 0.5, length: 0.28, volume: 0.25 },
    { from: 90, to: 50, at: 0.52, length: 0.2, volume: 0.12, type: 'triangle' },
  ],
  had: [
    { from: 660, at: 0, length: 0.14, volume: 0.1 },
    { from: 990, at: 0.11, length: 0.24, volume: 0.1 },
  ],
  again: [
    { from: 440, at: 0, length: 0.14, volume: 0.09 },
    { from: 370, at: 0.11, length: 0.2, volume: 0.09 },
  ],
}

let context: AudioContext | undefined

export function playSound(sound: Sound): void {
  if (getAppearance().sound !== 'on') return
  try {
    context ??= new AudioContext()
    void context.resume()
    for (const { from, to, at, length, volume, type = 'sine' } of SOUNDS[sound]) {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      const start = context.currentTime + at
      oscillator.type = type
      oscillator.frequency.setValueAtTime(from, start)
      if (to) oscillator.frequency.exponentialRampToValueAtTime(to, start + length)
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(volume, start + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.001, start + length)
      oscillator.connect(gain).connect(context.destination)
      oscillator.start(start)
      oscillator.stop(start + length + 0.05)
    }
  } catch {
    // No audio here: the page works without it.
  }
}
