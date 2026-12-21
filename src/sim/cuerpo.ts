// El primer cuerpo: muchas células que ya no se separan. La forma no se elige: sale de los genes del linaje,
// y el cuerpo se arma con reglas (cómo se divide, qué tipos de célula hay, dónde va cada una).
import type { Genes } from './mundo'

export type Forma = 'filamento' | 'esfera' | 'lamina' | 'racimo' | 'fronda' | 'esponja'
export const FORMAS: Record<Forma, { nombre: string; desc: string; dato: string; vel: number; luz: number; come: boolean; filtra: number }> = {
  filamento: { nombre: 'Filamento', desc: 'Tus células se dividen siempre en la misma dirección y quedan en fila: un hilo vivo que ondula.', dato: 'Las cianobacterias en filamento ya existían hace más de 2.000 millones de años, y todavía viven.', vel: 1, luz: 1, come: false, filtra: 1 },
  esfera: { nombre: 'Esfera nadadora', desc: 'Tus células con cola forman una bola hueca y reman todas juntas.', dato: 'El alga Volvox forma esferas de hasta 50.000 células que reman coordinadas.', vel: 1.4, luz: 1, come: false, filtra: 1 },
  lamina: { nombre: 'Lámina', desc: 'Una alfombra de células que se arrastra por el fondo y envuelve lo que encuentra.', dato: 'El placozoo es casi solo una lámina de células que se arrastra comiendo: uno de los animales más simples que existen.', vel: 0.75, luz: 1, come: true, filtra: 1.2 },
  racimo: { nombre: 'Racimo', desc: 'Las hijas nunca se sueltan y forman un racimo ramificado, pesado y difícil de tragar.', dato: 'En un laboratorio, unas levaduras se volvieron racimos de muchas células en solo 60 días, porque las más pesadas sobrevivían.', vel: 0.65, luz: 1, come: false, filtra: 1 },
  fronda: { nombre: 'Fronda', desc: 'Un tallo con hojas de células verdes que se estira hacia la luz.', dato: 'Hace unos 570 millones de años, los fondos marinos se llenaron de frondas parecidas a helechos: los rangeomorfos.', vel: 0.4, luz: 2.2, come: false, filtra: 1 },
  esponja: { nombre: 'Esponja', desc: 'Un tubo hueco lleno de poros que filtra el agua y se queda con la comida.', dato: 'Las esponjas no tienen órganos ni cerebro: filtran el agua por miles de poros. Son de los primeros animales.', vel: 0.35, luz: 1, come: false, filtra: 2.2 },
}

// La forma sale de lo que el linaje ya era (con un poco de azar).
export function formaDe(g: Genes): Forma {
  const r = () => Math.random() * 0.35
  const s: [Forma, number][] = [
    ['esfera', g.flagelo * 1.1 + r()], ['fronda', g.clorofila * 1.3 + r()], ['racimo', g.coraza + g.adhesion * 0.4 + r()],
    ['lamina', g.membrana + g.boca * 0.5 + r()], ['esponja', g.quimio * 0.9 + r()], ['filamento', 0.3 + r()],
  ]
  return s.sort((a, b) => b[1] - a[1])[0][0]
}
// Cuántas células tiene: el gen del tamaño ahora significa cuerpo más grande.
export const nCel = (g: Genes) => Math.max(4, Math.min(30, Math.round(4 + g.tamano * 9)))

export type Tipo = 'base' | 'nadar' | 'verde' | 'pared' | 'boca' | 'ojo'
// Qué hace cada célula del cuerpo: se reparten el trabajo según los genes.
export function tipos(g: Genes, n: number): Tipo[] {
  const t: Tipo[] = []
  const pon = (k: Tipo, m: number) => { for (let i = 0; i < m && t.length < n; i++) t.push(k) }
  pon('nadar', g.flagelo >= 0.05 ? Math.max(1, Math.round(n * Math.min(0.5, g.flagelo * 0.5))) : 0)
  pon('pared', Math.round(n * Math.min(0.5, g.coraza * 0.5)))
  pon('boca', g.membrana >= 0.3 ? 1 + Math.round(g.boca * 2) : 0)
  pon('ojo', g.ocelo >= 0.1 ? Math.max(1, Math.round(g.ocelo * 2)) : 0)
  pon('verde', Math.round(n * Math.min(0.7, g.clorofila * 0.7)))
  pon('base', n)
  return t
}

// Dónde va cada célula (en radios de célula). Adelante es +z.
export function forma3d(f: Forma, n: number): [number, number, number][] {
  const P: [number, number, number][] = [], S = 1.7
  if (f === 'filamento') for (let i = 0; i < n; i++) P.push([0, 0, ((n - 1) / 2 - i) * S])
  else if (f === 'esfera') { const R = 0.55 * Math.sqrt(n) + 0.8; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + 0.5) / n, rr = Math.sqrt(1 - y * y), a = i * 2.39996; P.push([Math.cos(a) * rr * R, y * R + R, Math.sin(a) * rr * R]) } }
  else if (f === 'lamina') for (let i = 0; i < n; i++) { const r = 0.95 * Math.sqrt(i) * S * 0.75, a = i * 2.39996; P.push([Math.cos(a) * r, 0, Math.sin(a) * r]) }
  else if (f === 'racimo') {
    const dir: [number, number][] = [[0, 0]]; P.push([0, 0.5, 0])
    for (let i = 1; i < n; i++) {
      const pa = Math.floor((i - 1) / 2), [th, ph] = dir[pa], nth = i < 3 ? (i === 1 ? 0 : Math.PI) : th + (i % 2 ? 0.8 : -0.8), nph = Math.min(1, ph + 0.25)
      dir.push([nth, nph]); const q = P[pa]; P.push([q[0] + Math.cos(nph) * Math.sin(nth) * S, q[1] + Math.sin(nph) * S * 0.6, q[2] + Math.cos(nph) * Math.cos(nth) * S])
    }
  } else if (f === 'fronda') {
    const tallo = Math.max(2, Math.ceil(n / 3))
    for (let i = 0; i < n; i++) { if (i < tallo) P.push([0, i * S, 0]); else { const k = i - tallo, nodo = 1 + (Math.floor(k / 2) % (tallo - 1)), m = 1 + Math.floor(k / (2 * (tallo - 1))); P.push([(k % 2 ? 1 : -1) * m * S * 0.9, nodo * S + 0.4 * m, 0]) } }
  } else for (let i = 0; i < n; i++) { const j = Math.floor(i / 6), a = (i % 6) * Math.PI / 3 + j * 0.5, r = 1.3 + 0.3 * j; P.push([Math.cos(a) * r, 0.3 + j * 1.4, Math.sin(a) * r]) }
  return P
}
// Qué tan ancho es (para chocar y comer).
export function ancho(f: Forma, n: number) {
  const P = forma3d(f, n); let m = 0
  for (const [x, , z] of P) m = Math.max(m, Math.hypot(x, z))
  return (f === 'filamento' ? m * 0.55 : m) + 1
}
