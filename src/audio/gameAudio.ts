import { MAIN_THEME, midiToFrequency, SOUND_PATTERNS, THEME_STEP_SECONDS } from './score'
import type { GameSound, SoundTone } from './score'

const SCHEDULE_AHEAD_SECONDS = 0.35
const SCHEDULE_INTERVAL_MS = 120

type AudioWindow = Window & {
  webkitAudioContext?: typeof AudioContext
}

class GameAudioEngine {
  private context: AudioContext | null = null
  private effectsGain: GainNode | null = null
  private effectsVolume = 1
  private musicGain: GainNode | null = null
  private musicVolume = 1
  private muted = false
  private nextStepTime = 0
  private pageHidden = false
  private schedulerId: number | null = null
  private step = 0
  private unlocked = false

  unlock() {
    this.unlocked = true
    if (!this.muted && !this.pageHidden) this.startMusic()
  }

  setMuted(muted: boolean) {
    this.muted = muted
    if (muted) this.pause()
    else if (this.unlocked && !this.pageHidden) this.startMusic()
  }

  setMusicVolume(volume: number) {
    this.musicVolume = Math.min(1, Math.max(0, volume))
    if (!this.muted && this.musicGain) this.setBusLevel(this.musicGain, 0.72 * this.musicVolume)
  }

  setEffectsVolume(volume: number) {
    this.effectsVolume = Math.min(1, Math.max(0, volume))
    if (!this.muted && this.effectsGain) this.setBusLevel(this.effectsGain, 0.85 * this.effectsVolume)
  }

  setPageHidden(hidden: boolean) {
    this.pageHidden = hidden
    if (hidden) this.pause()
    else if (this.unlocked && !this.muted) this.startMusic()
  }

  play(sound: GameSound) {
    if (!this.unlocked || this.muted || this.pageHidden) return
    const context = this.ensureContext()
    if (!context || !this.effectsGain) return
    if (context.state === 'suspended') void context.resume().catch(() => undefined)
    this.setBusLevel(this.effectsGain, 0.85 * this.effectsVolume)
    const startTime = context.currentTime + 0.015
    SOUND_PATTERNS[sound].forEach((tone) => {
      this.scheduleTone(context, this.effectsGain!, tone, startTime + tone.offset)
    })
  }

  private ensureContext() {
    if (this.context) return this.context
    if (typeof window === 'undefined') return null
    const AudioContextClass = window.AudioContext ?? (window as AudioWindow).webkitAudioContext
    if (!AudioContextClass) return null

    try {
      this.context = new AudioContextClass()
      this.musicGain = this.context.createGain()
      this.effectsGain = this.context.createGain()
      this.musicGain.gain.value = 0.0001
      this.effectsGain.gain.value = 0.0001
      this.musicGain.connect(this.context.destination)
      this.effectsGain.connect(this.context.destination)
      return this.context
    } catch {
      this.context = null
      this.musicGain = null
      this.effectsGain = null
      return null
    }
  }

  private startMusic() {
    const context = this.ensureContext()
    if (!context || !this.musicGain || !this.effectsGain || this.schedulerId !== null) return
    this.setBusLevel(this.musicGain, 0.72 * this.musicVolume)
    this.setBusLevel(this.effectsGain, 0.85 * this.effectsVolume)

    const begin = () => {
      if (this.muted || this.pageHidden || this.schedulerId !== null) return
      this.nextStepTime = context.currentTime + 0.06
      this.scheduleUpcomingTheme(context)
      this.schedulerId = window.setInterval(() => this.scheduleUpcomingTheme(context), SCHEDULE_INTERVAL_MS)
    }

    if (context.state === 'running') begin()
    else void context.resume().then(begin).catch(() => undefined)
  }

  private pause() {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId)
      this.schedulerId = null
    }
    if (!this.context) return
    if (this.musicGain) this.setBusLevel(this.musicGain, 0.0001)
    if (this.effectsGain) this.setBusLevel(this.effectsGain, 0.0001)
  }

  private scheduleUpcomingTheme(context: AudioContext) {
    while (this.nextStepTime < context.currentTime + SCHEDULE_AHEAD_SECONDS) {
      const greenNote = MAIN_THEME.green[this.step]
      const blueNote = MAIN_THEME.blue[this.step]
      if (greenNote !== null && this.musicGain) {
        this.scheduleTone(context, this.musicGain, {
          midi: greenNote,
          offset: 0,
          duration: THEME_STEP_SECONDS * 0.72,
          gain: 0.034,
          wave: 'triangle',
        }, this.nextStepTime)
      }
      if (blueNote !== null && this.musicGain) {
        this.scheduleTone(context, this.musicGain, {
          midi: blueNote,
          offset: 0,
          duration: THEME_STEP_SECONDS * 2.7,
          gain: 0.025,
          wave: 'sine',
        }, this.nextStepTime)
      }
      this.step = (this.step + 1) % MAIN_THEME.green.length
      this.nextStepTime += THEME_STEP_SECONDS
    }
  }

  private scheduleTone(context: AudioContext, destination: AudioNode, tone: SoundTone, startTime: number) {
    const oscillator = context.createOscillator()
    const envelope = context.createGain()
    const safeStart = Math.max(startTime, context.currentTime)
    const attackEnd = safeStart + Math.min(0.018, tone.duration / 3)
    const endTime = safeStart + tone.duration

    oscillator.type = tone.wave
    oscillator.frequency.setValueAtTime(midiToFrequency(tone.midi), safeStart)
    envelope.gain.setValueAtTime(0.0001, safeStart)
    envelope.gain.exponentialRampToValueAtTime(tone.gain, attackEnd)
    envelope.gain.exponentialRampToValueAtTime(0.0001, endTime)
    oscillator.connect(envelope)
    envelope.connect(destination)
    oscillator.addEventListener('ended', () => {
      oscillator.disconnect()
      envelope.disconnect()
    }, { once: true })
    oscillator.start(safeStart)
    oscillator.stop(endTime + 0.02)
  }

  private setBusLevel(bus: GainNode, level: number) {
    const now = this.context?.currentTime ?? 0
    bus.gain.cancelScheduledValues(now)
    bus.gain.setTargetAtTime(level, now, 0.035)
  }
}

export const gameAudio = new GameAudioEngine()
