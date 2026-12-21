// El primer cuerpo: muchas células que ya no se separan. La forma no se elige: sale de los genes del linaje,
// y el cuerpo se arma con reglas (cómo se divide, qué tipos de célula hay, dónde va cada una).
import type { Genes } from './mundo'

export type Forma = 'filamento' | 'esfera' | 'lamina' | 'racimo' | 'fronda' | 'esponja' | 'gusano' | 'estrella' | 'artropodo'
export const FORMAS: Record<Forma, { nombre: string; desc: string; dato: string; vel: number; luz: number; come: boolean; filtra: number }> = {
  filamento: { nombre: 'Filamento', desc: 'Tus células se dividen siempre en la misma dirección y quedan en fila: un hilo vivo que ondula.', dato: 'Las cianobacterias en filamento ya existían hace más de 2.000 millones de años, y todavía viven.', vel: 1, luz: 1, come: false, filtra: 1 },
  esfera: { nombre: 'Esfera nadadora', desc: 'Tus células con cola forman una bola hueca y reman todas juntas.', dato: 'El alga Volvox forma esferas de hasta 50.000 células que reman coordinadas.', vel: 1.4, luz: 1, come: false, filtra: 1 },
  lamina: { nombre: 'Lámina', desc: 'Una alfombra de células que se arrastra por el fondo y envuelve lo que encuentra.', dato: 'El placozoo es casi solo una lámina de células que se arrastra comiendo: uno de los animales más simples que existen.', vel: 0.75, luz: 1, come: true, filtra: 1.2 },
  racimo: { nombre: 'Racimo', desc: 'Las hijas nunca se sueltan y forman un racimo ramificado, pesado y difícil de tragar.', dato: 'En un laboratorio, unas levaduras se volvieron racimos de muchas células en solo 60 días, porque las más pesadas sobrevivían.', vel: 0.65, luz: 1, come: false, filtra: 1 },
  fronda: { nombre: 'Fronda', desc: 'Un tallo con hojas de células verdes que se estira hacia la luz.', dato: 'Hace unos 570 millones de años, los fondos marinos se llenaron de frondas parecidas a helechos: los rangeomorfos.', vel: 0.4, luz: 2.2, come: false, filtra: 1 },
  gusano: { nombre: 'Gusano', desc: 'Un cuerpo largo hecho de trozos repetidos, con cabeza adelante y cola atrás.', dato: 'Los primeros cuerpos con lado izquierdo y derecho dejaron huellas de arrastre en el barro hace unos 560 millones de años.', vel: 1, luz: 1, come: false, filtra: 1 },
  estrella: { nombre: 'Estrella', desc: 'Brazos iguales alrededor de un centro: no tiene adelante ni atrás.', dato: 'Las estrellas de mar no tienen cerebro: cada brazo tiene sus nervios y puede guiar al resto.', vel: 1, luz: 1, come: false, filtra: 1 },
  artropodo: { nombre: 'Caminante con patas', desc: 'Trozos repetidos, con pares de patas que pisan el fondo.', dato: 'Los trilobites, con patas en cada trozo de su cuerpo, caminaron por el fondo del mar durante 270 millones de años.', vel: 1, luz: 1, come: false, filtra: 1 },
  esponja: { nombre: 'Esponja', desc: 'Un tubo hueco lleno de poros que filtra el agua y se queda con la comida.', dato: 'Las esponjas no tienen órganos ni cerebro: filtran el agua por miles de poros. Son de los primeros animales.', vel: 0.35, luz: 1, come: false, filtra: 2.2 },
}

// LA RECETA: el cuerpo no se dibuja de antemano. El linaje hereda reglas de crecimiento
// (simetría, trozos que se repiten, qué sale de cada trozo, la piel, lo que va adelante, el interior)
// y el cuerpo se arma en vivo aplicándolas célula por célula, como un embrión.
export type Ap = 'nada' | 'cilio' | 'cola' | 'aleta' | 'pata' | 'pinza'
export type Receta = { sim: 'ninguna' | 'radial' | 'bilateral'; seg: number; ap: Ap[]; tam: number[]; piel: 'blanda' | 'dura' | 'espinas'; frente: 'nada' | 'ojo' | 'boca' | 'antena' | 'ojoboca'; interior: 'normal' | 'verde' | 'reserva' | 'veneno' }
export type Tipo = 'base' | 'verde' | 'reserva' | 'veneno' | 'pared' | 'espina' | 'nadar' | 'cilio' | 'aleta' | 'pata' | 'pinza' | 'boca' | 'ojo' | 'antena'
export type Pieza = { p: [number, number, number]; t: Tipo }

// La primera receta sale de lo que el linaje ya era (con algo de azar).
export function recetaDe(g: Genes): Receta {
  const r = () => Math.random() * 0.5
  const sims: [Receta['sim'], number][] = [['bilateral', g.flagelo * 1.2 + g.quimio * 0.5 + r()], ['radial', g.clorofila + g.coraza * 0.3 + r()], ['ninguna', g.membrana * 0.6 + g.adhesion * 0.3 + r()]]
  const sim = sims.sort((a, b) => b[1] - a[1])[0][0]
  const seg = sim === 'ninguna' ? 2 + Math.round(Math.random()) : Math.max(3, Math.min(6, Math.round(3 + g.tamano * 2 + Math.random() * 1.5)))
  const ap: Ap[] = Array.from({ length: seg }, () => 'nada')
  if (g.flagelo >= 0.3) { if (sim === 'bilateral') ap[seg - 1] = 'cola'; else ap.fill('cilio') }
  const boca = g.membrana >= 0.5 || g.boca >= 0.5
  return {
    sim, seg, ap, tam: Array.from({ length: seg }, () => (Math.random() < 0.5 ? 1.3 : 1)),
    piel: g.coraza >= 0.4 ? 'dura' : 'blanda',
    frente: g.ocelo >= 0.2 ? (boca ? 'ojoboca' : 'ojo') : boca ? 'boca' : g.quimio >= 0.3 ? 'antena' : 'nada',
    interior: g.clorofila >= 0.3 ? 'verde' : 'normal',
  }
}

// Dónde va cada célula, en el orden en que crecen (en radios de célula; adelante es +z).
export function plano(r: Receta): Pieza[] {
  const P: Pieza[] = [], S = 1.7, dentro: Tipo = r.interior === 'normal' ? 'base' : r.interior
  const fuera: Tipo = r.piel === 'dura' ? 'pared' : r.piel === 'espinas' ? 'espina' : dentro
  const pon = (x: number, y: number, z: number, t: Tipo) => P.push({ p: [x, y, z], t })
  const par = (x: number, y: number, z: number, t: Tipo) => { pon(x, y, z, t); pon(-x, y, z, t) }
  const frente = (z: number, y = 0) => {
    if (r.frente === 'boca' || r.frente === 'ojoboca') pon(0, y, z + S, 'boca')
    if (r.frente === 'ojo' || r.frente === 'ojoboca') par(0.7 * S, y + 0.6, z + 0.5 * S, 'ojo')
    if (r.frente === 'antena') { par(0.5 * S, y + 0.3, z + S, 'antena'); par(0.9 * S, y + 0.6, z + 2 * S, 'antena') }
  }
  if (r.sim === 'bilateral') {
    const z = (i: number) => ((r.seg - 1) / 2 - i) * S
    for (let i = 0; i < r.seg; i++) {
      const ancho = r.tam[i] >= 1.2 ? 1 : 0, zi = z(i), xo = (ancho + 1) * S
      pon(0, 0, zi, ancho ? dentro : fuera); if (ancho) par(S, 0, zi, fuera)
      if (i === 0) frente(zi)
      const a = r.ap[i]
      if (a === 'cola') { pon(0, 0, zi - S, 'nadar'); pon(0, 0, zi - 2 * S, 'nadar') }
      else if (a === 'cilio') par(xo, 0, zi, 'cilio')
      else if (a === 'aleta') par(xo, 0, zi, 'aleta')
      else if (a === 'pata') { par(xo, -0.6, zi, 'pata'); par(xo + 0.8 * S, -1.4, zi, 'pata') }
      else if (a === 'pinza') { par(xo, 0, zi + 0.6 * S, 'pinza'); par(xo + 0.3 * S, 0, zi + 1.5 * S, 'pinza') }
    }
  } else if (r.sim === 'radial') {
    const brazos = Math.max(3, r.seg + 1), largo = r.tam.some(t => t >= 1.2) ? 2 : 1
    pon(0, 0, 0, r.frente === 'boca' || r.frente === 'ojoboca' ? 'boca' : dentro)
    if (r.frente === 'ojo' || r.frente === 'ojoboca') pon(0, 0.9, 0, 'ojo')
    for (let j = 1; j <= largo; j++) for (let k = 0; k < brazos; k++) { const a = k / brazos * Math.PI * 2; pon(Math.sin(a) * j * S, 0, Math.cos(a) * j * S, j === largo ? fuera : dentro) }
    for (let k = 0; k < brazos; k++) {
      const a = k / brazos * Math.PI * 2, d = (largo + 1) * S, t = r.ap[k % r.ap.length]
      if (t === 'nada') continue
      pon(Math.sin(a) * d, t === 'pata' ? -0.8 : 0, Math.cos(a) * d, t === 'cola' ? 'nadar' : t)
    }
  } else {
    const n = r.seg * 3
    for (let i = 0; i < n; i++) { const rr = 0.95 * Math.sqrt(i) * S * 0.75, a = i * 2.39996; pon(Math.cos(a) * rr, 0, Math.sin(a) * rr, i >= n - 5 ? fuera : dentro) }
    if (r.frente === 'boca' || r.frente === 'ojoboca') P[0].t = 'boca'
    if (r.frente === 'ojo' || r.frente === 'ojoboca') pon(0, 0.9, 0, 'ojo')
    // lo que le sale va en el borde, repartido alrededor
    const borde = 0.95 * Math.sqrt(n) * S * 0.75 + S
    r.ap.forEach((t, i) => { if (t === 'nada') return; const a = i / r.ap.length * Math.PI * 2 + 0.4, x = Math.sin(a) * borde, z = Math.cos(a) * borde
      if (t === 'pata' || t === 'pinza' || t === 'aleta' || t === 'cilio') { pon(x, t === 'pata' ? -0.8 : 0, z, t); pon(-x, t === 'pata' ? -0.8 : 0, z, t) } else pon(x, 0, z, 'nadar') })
  }
  return P
}
// el centro de lo que ya creció: un cuerpo de pocas células se mide y se dibuja alrededor de ellas, no del cuerpo adulto que todavía no existe
export function centro(P: Pieza[], n: number): [number, number] { const k = Math.max(1, Math.min(n, P.length)); let x = 0, z = 0; for (let i = 0; i < k; i++) { x += P[i].p[0]; z += P[i].p[2] } return [x / k, z / k] }
export const ancho = (P: Pieza[], n: number) => { const [cx, cz] = centro(P, n); let m = 0; for (let i = 0; i < Math.min(n, P.length); i++) m = Math.max(m, Math.hypot(P[i].p[0] - cx, P[i].p[2] - cz)); return m + 1 }
export function cuenta(P: Pieza[], n: number) { const k: Record<string, number> = {}; for (let i = 0; i < Math.min(n, P.length); i++) k[P[i].t] = (k[P[i].t] ?? 0) + 1; return k }

// Cómo se llama lo que salió (solo un nombre: el cuerpo es la receta).
export function familia(r: Receta): Forma {
  const ap = new Set(r.ap)
  if (r.sim === 'bilateral') return ap.has('pata') || ap.has('pinza') ? 'artropodo' : r.seg >= 5 && r.tam.every(t => t < 1.2) ? 'filamento' : 'gusano'
  if (r.sim === 'radial') return ap.has('cilio') || ap.has('cola') ? 'esfera' : r.interior === 'verde' ? 'fronda' : 'estrella'
  if (ap.has('pata') || ap.has('pinza')) return 'artropodo'
  return r.piel === 'dura' ? 'racimo' : r.frente === 'antena' ? 'esponja' : 'lamina'
}

// LAS MUTACIONES DE LA RECETA: al copiarse, una regla sale distinta. Lo que viviste no la cambia directo,
// pero sí decide qué cambios sobreviven (por eso el sesgo): en el barro ganan las patas, entre cazadoras la piel dura…
export type Sesgo = Partial<Record<'pata' | 'pinza' | 'aleta' | 'cola' | 'cilio' | 'dup' | 'menos' | 'ancho' | 'piel' | 'ojo' | 'antena' | 'boca' | 'verde' | 'reserva' | 'veneno' | 'quitar' | 'sim', number>>
const ORD = ['primer', 'segundo', 'tercer', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo']
export function mutarReceta(r0: Receta, sesgo: Sesgo, veces: number): { r: Receta; txt: string[]; que: (keyof Sesgo)[] } {
  const r: Receta = JSON.parse(JSON.stringify(r0)), txt: string[] = [], que: (keyof Sesgo)[] = []
  const trozo = (i: number) => r.sim === 'bilateral' ? `en el ${ORD[i]} trozo` : r.sim === 'radial' ? 'en las puntas de los brazos' : 'en un borde'
  const ops: [keyof Sesgo, () => string | null][] = [
    ['pata', () => { const i = Math.floor(Math.random() * r.seg); if (r.ap[i] === 'pata') return null; r.ap[i] = 'pata'; return `les creció un par de patas ${trozo(i)}` }],
    ['pinza', () => { const i = r.sim === 'bilateral' ? 0 : Math.floor(Math.random() * r.seg); if (r.ap[i] === 'pinza') return null; r.ap[i] = 'pinza'; return `las patas ${r.sim === 'bilateral' ? 'de adelante' : 'de un brazo'} se les volvieron pinzas` }],
    ['aleta', () => { const i = Math.floor(Math.random() * r.seg); if (r.ap[i] === 'aleta') return null; r.ap[i] = 'aleta'; return `les salieron aletas ${trozo(i)}` }],
    ['cola', () => { const i = r.seg - 1; if (r.ap[i] === 'cola') return null; r.ap[i] = 'cola'; return 'les creció una cola para nadar' }],
    ['cilio', () => { const i = Math.floor(Math.random() * r.seg); if (r.ap[i] === 'cilio') return null; r.ap[i] = 'cilio'; return `les salieron pelitos que reman ${trozo(i)}` }],
    ['dup', () => { if (r.seg >= 8) return null; const i = Math.floor(Math.random() * r.seg); r.ap.splice(i, 0, r.ap[i]); r.tam.splice(i, 0, r.tam[i]); r.seg++; return 'un trozo de su cuerpo se copió dos veces: ahora es más largo' }],
    ['menos', () => { if (r.seg <= 2) return null; const i = Math.floor(Math.random() * r.seg); r.ap.splice(i, 1); r.tam.splice(i, 1); r.seg--; return 'perdió un trozo del cuerpo: ahora es más corto' }],
    ['ancho', () => { const i = Math.floor(Math.random() * r.seg); if (r.tam[i] >= 1.2) return null; r.tam[i] = 1.3; return `se les ensanchó el cuerpo ${trozo(i)}` }],
    ['piel', () => { if (r.piel === 'espinas') return null; r.piel = r.piel === 'blanda' ? 'dura' : 'espinas'; return r.piel === 'dura' ? 'su piel se endureció: una coraza' : 'a su coraza le salieron espinas' }],
    ['ojo', () => { if (r.frente === 'ojo' || r.frente === 'ojoboca') return null; r.frente = r.frente === 'boca' ? 'ojoboca' : 'ojo'; return 'les salieron ojos adelante' }],
    ['antena', () => { if (r.frente === 'antena') return null; r.frente = 'antena'; return 'les salieron antenas que huelen' }],
    ['boca', () => { if (r.frente === 'boca' || r.frente === 'ojoboca') return null; r.frente = r.frente === 'ojo' ? 'ojoboca' : 'boca'; return 'les salió una boca adelante' }],
    ['verde', () => { if (r.interior === 'verde') return null; r.interior = 'verde'; return 'sus células de adentro se volvieron verdes y comen luz' }],
    ['reserva', () => { if (r.interior === 'reserva') return null; r.interior = 'reserva'; return 'sus células de adentro guardan grasa de reserva' }],
    ['veneno', () => { if (r.interior === 'veneno') return null; r.interior = 'veneno'; return 'sus células de adentro se llenaron de veneno: quien la traga lo paga' }],
    ['quitar', () => { const i = r.ap.findIndex(a => a !== 'nada'); if (i < 0) return null; const a = r.ap[i]; r.ap[i] = 'nada'; return `perdió ${a === 'pata' ? 'un par de patas' : a === 'pinza' ? 'las pinzas' : a === 'cola' ? 'la cola' : a === 'aleta' ? 'unas aletas' : 'unos pelitos'}: mantenerlos costaba y no le servían` }],
    ['sim', () => { if (r.sim === 'ninguna') { r.sim = 'bilateral'; return 'su cuerpo se ordenó: ahora tiene cabeza adelante y cola atrás' } return null }],
  ]
  for (let k = 0; k < veces; k++) {
    const pesos = ops.map(([n]) => (n === 'sim' ? 0.1 : 0.3) + Math.min(3, sesgo[n] ?? 0))
    for (let intento = 0; intento < 6; intento++) {
      let x = Math.random() * pesos.reduce((a, b) => a + b, 0), j = 0; while (x > pesos[j]) x -= pesos[j++]
      const [n, f] = ops[Math.min(j, ops.length - 1)], t = f(); if (t) { txt.push(t); que.push(n); break }
    }
  }
  return { r, txt, que }
}

// Con pareja: la hija toma cada parte de la receta de una de las dos madres, al azar.
export function mezclarRecetas(a: Receta, b: Receta): Receta {
  const de = <T>(x: T, y: T) => (Math.random() < 0.5 ? x : y)
  const base = de(a, b), otra = base === a ? b : a, r: Receta = JSON.parse(JSON.stringify(base))
  for (let i = 0; i < r.seg; i++) { if (i < otra.seg && Math.random() < 0.5) { r.ap[i] = otra.ap[i]; r.tam[i] = otra.tam[i] } }
  r.piel = de(a.piel, b.piel); r.frente = de(a.frente, b.frente); r.interior = de(a.interior, b.interior)
  return r
}

// Qué cambió entre dos recetas, dicho en simple (para contar lo que la selección dejó).
export function diferencias(a: Receta, b: Receta): string[] {
  const t: string[] = [], AP: Record<Ap, string> = { nada: '', cilio: 'pelitos que reman', cola: 'una cola', aleta: 'aletas', pata: 'un par de patas', pinza: 'pinzas' }
  if (b.seg > a.seg) t.push('tenían el cuerpo más largo, con un trozo más'); else if (b.seg < a.seg) t.push('tenían el cuerpo más corto')
  const ga = new Set(a.ap), gb = new Set(b.ap)
  for (const x of gb) if (x !== 'nada' && !ga.has(x)) t.push(`tenían ${AP[x]}`)
  for (const x of ga) if (x !== 'nada' && !gb.has(x)) t.push(`ya no tenían ${AP[x]}`)
  if (a.piel !== b.piel) t.push(b.piel === 'dura' ? 'tenían la piel dura, como coraza' : b.piel === 'espinas' ? 'tenían espinas' : 'tenían la piel blanda')
  if (a.frente !== b.frente) t.push(b.frente === 'nada' ? 'ya no tenían nada adelante' : `tenían ${b.frente === 'ojo' ? 'ojos' : b.frente === 'boca' ? 'boca' : b.frente === 'antena' ? 'antenas' : 'ojos y boca'} adelante`)
  if (a.interior !== b.interior) t.push(b.interior === 'verde' ? 'tenían células verdes que comen luz' : b.interior === 'reserva' ? 'guardaban grasa de reserva' : b.interior === 'veneno' ? 'tenían veneno' : 'tenían el interior común')
  if (a.sim !== b.sim) t.push('tenían el cuerpo ordenado de otra forma')
  return t
}
