// 用声音包络模拟水流、拨弦和开花泛音，无外部音频请求。
export function chimes() {
  let ctx,
    master,
    air,
    enabled = true
  function unlock() {
    if (!enabled || !window.AudioContext) return
    if (!ctx) {
      ctx = new AudioContext()
      master = ctx.createGain()
      master.gain.value = 0.22
      master.connect(ctx.destination)
      const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
      const a = buf.getChannelData(0)
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 0.2 - 0.1
      air = ctx.createBufferSource()
      air.buffer = buf
      air.loop = true
      const filter = ctx.createBiquadFilter()
      filter.frequency.value = 650
      air.connect(filter).connect(master)
      air.start()
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  }
  function note(hz, delay = 0, len = 1, gain = 0.24) {
    if (!ctx || !enabled) return
    const at = ctx.currentTime + delay
    const osc = ctx.createOscillator(),
      vol = ctx.createGain()
    osc.frequency.value = hz
    vol.gain.setValueAtTime(0.0001, at)
    vol.gain.exponentialRampToValueAtTime(gain, at + 0.04)
    vol.gain.exponentialRampToValueAtTime(0.0001, at + len)
    osc.connect(vol).connect(master)
    osc.start(at)
    osc.stop(at + len + 0.1)
  }
  return {
    unlock,
    note,
    // 一只手一条持续声部。拉动速度控制音量，弧长抬升音高，停止时快速淡出。
    growth() {
      if (!ctx || !enabled) return
      const reed = ctx.createOscillator(),
        gain = ctx.createGain()
      reed.type = 'triangle'
      gain.gain.value = 0
      reed.connect(gain).connect(master)
      reed.start()
      return {
        drive(rate, length) {
          const now = ctx.currentTime
          gain.gain.setTargetAtTime(0.092 * rate, now, 0.048)
          reed.frequency.setTargetAtTime(
            147 * (1 + 0.57 * Math.min(length, 2.4) + rate * 0.21),
            now,
            0.08,
          )
        },
        stop() {
          gain.gain.setTargetAtTime(0, ctx.currentTime, 0.038)
          reed.onended = () => {
            reed.disconnect()
            gain.disconnect()
          }
          reed.stop(ctx.currentTime + 0.24)
        },
      }
    },
    bloom(grand) {
      const pitches = grand ? [196, 294, 392, 494, 587, 784, 880, 988, 1175, 1568] : [440, 660, 880]
      pitches.forEach((f, i) => note(f, grand ? i * 1.04 : i * 0.105, grand ? 3 : 1.65))
    },
    toggle() {
      enabled = !enabled
      if (enabled) unlock()
      if (master) master.gain.value = enabled ? 0.22 : 0
      return enabled
    },
    pause() {
      ctx?.suspend()
    },
    dispose() {
      air?.stop()
      ctx?.close()
    },
  }
}
