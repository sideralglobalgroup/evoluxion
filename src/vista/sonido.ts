// Sonido generado (sin archivos): agua de fondo que se apaga en lo hondo, y golpes cortos para lo que pasa.
// El navegador solo deja sonar después de que tocas una tecla o haces clic.
let ctx: AudioContext | null = null, filtro: BiquadFilterNode, fondo: GainNode, ultimo: Record<string, number> = {}

export function encender() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return }
  ctx = new AudioContext()
  // ruido de agua: ruido blanco pasado por un filtro grave
  const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true
  filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 500
  fondo = ctx.createGain(); fondo.gain.value = 0.05
  src.connect(filtro).connect(fondo).connect(ctx.destination); src.start()
}

// hondo: 0 en la orilla, 1 en lo más profundo
export function ambiente(hondo: number) {
  if (!ctx) return
  filtro.frequency.setTargetAtTime(700 - 550 * hondo, ctx.currentTime, 0.5)
  fondo.gain.setTargetAtTime(0.06 - 0.025 * hondo, ctx.currentTime, 0.5)
}

function tono(f0: number, f1: number, dur: number, vol: number, tipo: OscillatorType = 'sine') {
  if (!ctx) return
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime
  o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur)
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur)
}

export function sonar(que: string) {
  if (!ctx) return
  const ahora = performance.now()
  if (ahora - (ultimo[que] ?? 0) < (que === 'comer' ? 90 : 400)) return
  ultimo[que] = ahora
  switch (que) {
    case 'comer': tono(600 + Math.random() * 300, 1200, 0.08, 0.05); break // burbuja
    case 'dividir': tono(400, 800, 0.25, 0.08, 'triangle'); setTimeout(() => tono(800, 1000, 0.2, 0.06, 'triangle'), 120); break
    case 'tragar': tono(300, 60, 0.35, 0.12, 'sawtooth'); break
    case 'temblor': tono(50, 35, 1.5, 0.25, 'sawtooth'); break
    case 'explosion': tono(120, 30, 1.2, 0.35, 'square'); break
    case 'ola': tono(200, 80, 1.4, 0.1, 'triangle'); break
    case 'muerte': tono(500, 120, 0.8, 0.1); break
  }
}
