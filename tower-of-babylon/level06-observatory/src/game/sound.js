// Each note is a short fundamental and an inharmonic brass partial.
// No sound or AudioContext is created until the first gesture.
export function chimes() {
  let ctx,
    bus,
    enabled = true,
    last = -10
  function start() {
    if (!enabled || !window.AudioContext) return
    if (!ctx) {
      ctx = new AudioContext()
      bus = ctx.createGain()
      bus.gain.value = 0.51
      bus.connect(ctx.destination)
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  }
  function note(frequency, length = 0.9, volume = 0.14, delay = 0) {
    if (!ctx || !enabled || ctx.state !== 'running') return
    const t = ctx.currentTime + delay
    for (const [ratio, weight] of [
      [1, 1],
      [2.014, 0.21],
      [3.98, 0.06],
    ]) {
      const o = ctx.createOscillator(),
        g = ctx.createGain()
      o.frequency.value = frequency * ratio
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(weight * volume, t + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, t + length / Math.sqrt(ratio))
      o.connect(g).connect(bus)
      o.start(t)
      o.stop(t + length + 0.04)
    }
  }
  function play(event, h) {
    if (!ctx || !enabled) return
    if (event === 'tick' && ctx.currentTime - last > 0.085) {
      note(h.note * 3, 0.074, 0.028)
      last = ctx.currentTime
    }
    if (event === 'near') note(h.note * 2, 0.44, 0.11)
    if (event === 'grab') note(h.note, 0.45, 0.092)
    if (event === 'lock') {
      note(h.note * 0.5, 1.9, 0.15)
      note(h.note * 2, 1.6, 0.15, 0.06)
    }
    if (event === 'portal') {
      note(220, 1.4)
      note(330, 1.5, 0.11, 0.11)
    }
    if (event === 'reveal')
      [146.83, 220, 293.66, 369.99, 440, 587.33, 880, 1174.66, 1479.98].forEach((f, j) =>
        note(f, 3.3, 0.165 - j * 0.011, 0.29 + j * 0.196),
      )
  }
  return {
    start,
    play,
    get enabled() {
      return enabled
    },
    toggle() {
      enabled = !enabled
      if (enabled) start()
      if (bus) bus.gain.setTargetAtTime(enabled ? 0.51 : 0, ctx.currentTime, 0.035)
      note(587.33)
    },
    pause() {
      ctx?.suspend().catch(() => {})
    },
    dispose() {
      ctx?.close().catch(() => {})
    },
  }
}
