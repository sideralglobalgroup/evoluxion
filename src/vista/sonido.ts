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

// Música de fondo: un acorde suave que respira y cambia lento; con peligro cerca se pone tenso.
let notas: OscillatorNode[] = [], musica: GainNode, acorde = 0
const ACORDES = [[220, 277, 330, 415], [196, 247, 294, 370], [175, 220, 262, 330], [165, 208, 247, 311]]
export function musicaInicio() {
  if (!ctx || notas.length) return
  musica = ctx.createGain(); musica.gain.value = 0.018
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.connect(musica).connect(ctx.destination)
  notas = ACORDES[0].map(fr => { const o = ctx!.createOscillator(); o.type = 'triangle'; o.frequency.value = fr; o.connect(f); o.start(); return o })
  setInterval(() => { if (!ctx) return; acorde = (acorde + 1) % ACORDES.length; ACORDES[acorde].forEach((fr, i) => notas[i].frequency.setTargetAtTime(fr * (tension ? 1.06 : 1), ctx!.currentTime, 2.5)) }, 9000)
}
let tension = false
export function peligro(si: boolean) {
  if (!ctx || !notas.length || si === tension) return; tension = si
  notas[3].frequency.setTargetAtTime(ACORDES[acorde][3] * (si ? 1.06 : 1), ctx.currentTime, 0.4)
  musica.gain.setTargetAtTime(si ? 0.03 : 0.018, ctx.currentTime, 0.5)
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
    case 'logro': [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tono(f, f, 0.5, 0.06, 'triangle'), i * 110)); break
    case 'muerte': tono(500, 120, 0.8, 0.1); break
  }
}
