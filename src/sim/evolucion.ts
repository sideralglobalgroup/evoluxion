// El salto de generación. Nadie elige nada: cada hija nace un poco distinta (mutación al azar),
// y solo heredan las que sobreviven (selección natural) o las que tuvieron suerte (deriva).
// También cambia el mar, nacen especies nuevas y otras se extinguen.
import B from '../datos/balance.json'
import { FORMAS, recetaDe, familia, mutarReceta, type Sesgo } from './cuerpo'
import { azar, CUERPO, type Partida, type Vida, type Genes, type Linaje } from './mundo'

export const NOMBRE: Record<keyof Genes, string> = {
  tamano: 'Tamaño', flagelo: 'Flagelo (cola para nadar)', quimio: 'Sensores químicos', clorofila: 'Clorofila (energía de la luz)',
  ocelo: 'Mancha ocular', membrana: 'Membrana flexible', boca: 'Boca', adhesion: 'Adhesión (vivir pegadas)',
  pigmento: 'Pigmento (protege del sol)', termo: 'Resistencia al calor', abrigo: 'Resistencia al frío', coraza: 'Pared dura', respira: 'Respirar oxígeno',
}
// Cada rasgo dicho con artículo, para la narración.
const DOC: Record<keyof Genes, string> = {
  tamano: 'un cuerpo más grande', flagelo: 'una cola para nadar', quimio: 'una forma de oler la comida', clorofila: 'un verde que come luz',
  ocelo: 'una mancha que siente la luz', membrana: 'una membrana capaz de envolver', boca: 'una abertura para tragar', adhesion: 'una piel pegajosa',
  pigmento: 'un color que protege del sol', termo: 'una química que aguanta el calor', abrigo: 'una química que aguanta el frío', coraza: 'una pared dura', respira: 'una forma de usar el oxígeno',
}
const VENTAJA: Record<keyof Genes, string> = {
  tamano: 'las grandes guardaban más energía', flagelo: 'las que nadaban mejor comían primero', quimio: 'las que olían de lejos comían más',
  clorofila: 'la luz les daba de comer', ocelo: 'encontraban mejores lugares', membrana: 'podían tragarse a otras', boca: 'tragaban más rápido',
  adhesion: 'juntas se protegían', pigmento: 'el sol las quemaba menos', termo: 'comían junto al fuego sin morir', abrigo: 'el frío ya no las mataba', coraza: 'cruzaban el ácido', respira: 'el oxígeno les daba más energía',
}
// Cómo se dice "tenían más de esto".
const MAS: Record<keyof Genes, string> = {
  tamano: 'cuerpos más grandes', flagelo: 'colas más largas', quimio: 'mejor olfato químico', clorofila: 'más verde para comer luz',
  ocelo: 'manchas oculares más grandes', membrana: 'membranas más flexibles', boca: 'bocas más grandes', adhesion: 'pieles más pegajosas',
  pigmento: 'más color contra el sol', termo: 'más resistencia al calor', abrigo: 'más resistencia al frío', coraza: 'paredes más duras', respira: 'más capacidad de usar el oxígeno',
}
const CAUSA: Record<string, string> = { virus: 'un virus', calor: 'el calor de las fumarolas', sol: 'el sol', frio: 'el hielo', acido: 'el ácido', tragada: 'otras células que las tragaron', hambre: 'el hambre', tierra: 'las olas que las dejaron en la arena', oxigeno: 'el oxígeno' }
// Qué rasgo salva de cada muerte.
const SALVA: Record<string, keyof Genes> = { sol: 'pigmento', acido: 'coraza', frio: 'abrigo', calor: 'termo', oxigeno: 'respira', tragada: 'tamano', hambre: 'quimio', tierra: 'flagelo' }
const cap = (t: string) => t[0].toUpperCase() + t.slice(1)
const el = (t: string) => t.replace(/^un /, 'el ').replace(/^una /, 'la ')
const claves = (g: Genes) => Object.keys(g) as (keyof Genes)[]
export const media = (gs: Genes[]): Genes => { const m = { ...gs[0] }; for (const k of claves(m)) m[k] = gs.reduce((s, g) => s + g[k], 0) / gs.length; return m }
const muestra = <T>(a: T[], n: number) => [...a].sort(() => Math.random() - 0.5).slice(0, n)
const mayor = (r: Record<string, number>) => Object.entries(r).sort((a, b) => b[1] - a[1])[0]?.[0]
export const miles = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

// El rasgo en que más se distinguen las que sobrevivieron de todas las que vivieron.
function seleccion(todas: Genes[], vivas: Genes[]) {
  if (!todas.length || !vivas.length) return null
  const a = media(todas), b = media(vivas)
  const r = claves(a).map(k => ({ gen: k, d: b[k] - a[k] })).filter(x => x.gen === 'tamano' ? Math.abs(x.d) > 0.04 : x.d > 0.02).sort((x, y) => Math.abs(y.d) - Math.abs(x.d))
  return r[0] ?? null
}

// Datos reales, uno por etapa: se prefiere el que tenga que ver con lo que acaba de pasar.
const DATOS: Record<string, string> = {
  sexo: 'El sexo apareció hace más de mil millones de años. Mezclar genes hace hijas variadas: más difíciles de matar para un virus.',
  virusgen: 'Cerca del 8% de tus genes son restos de virus antiguos. Uno de ellos ayuda a formar la placenta.',
  virus: 'Los virus se esparcen mejor entre seres idénticos. Por eso un cultivo de clones puede morir entero por una sola plaga.',
  noche: 'Las primeras células verdes vivían al ritmo del día: comían luz de día y se defendían de noche.',
  seleccion: 'Darwin lo llamó selección natural: no gana la más fuerte, gana la que deja hijas.',
  deriva: 'A veces un rasgo se hereda por pura suerte, no porque sirva. Se llama deriva genética.',
  mutacion: 'La mayoría de las mutaciones no sirven para nada, o hacen daño. Solo unas pocas ayudan.',
  estres: 'Cuando una bacteria está en peligro, muta más rápido. Es una apuesta: casi todas pierden, alguna gana.',
  mito: 'Las mitocondrias de tus células fueron bacterias tragadas que nunca se digirieron.',
  roce: 'Las bacterias se pasan genes al tocarse. Así se esparce hoy la resistencia a los antibióticos.',
  caza: 'Tragarse a otra célula envolviéndola se llama fagocitosis. Tus glóbulos blancos lo hacen todos los días.',
  oxigeno: 'Hace unos 2.400 millones de años, bacterias verdes llenaron el mar y el aire de oxígeno. Para casi toda la vida de entonces fue veneno.',
  hielo: 'Poco después de llegar el oxígeno, la Tierra se congeló casi entera durante millones de años.',
  sol: 'Todavía no había capa de ozono: la luz ultravioleta dañaba a cualquier célula sin protección.',
  fumarola: 'Muchos científicos creen que la vida empezó junto a fumarolas del fondo del mar, comiendo química de la roca.',
  especie: 'Cuando un grupo queda aislado mucho tiempo, cambia tanto que ya no puede mezclarse con los otros: nace una especie.',
  extincion: 'Más del 99% de las especies que han existido ya se extinguieron.',
  colonia: 'El alga Volvox vive en colonias de miles de células que nadan juntas: un paso entre célula y cuerpo.',
  mar: 'Los mares de entonces tenían mucho hierro disuelto y probablemente se veían verdosos.',
  tiempo: 'Durante unos 2.000 millones de años, toda la vida de la Tierra fue de una sola célula.',
  cloro: 'Los cloroplastos de las plantas también fueron bacterias verdes tragadas hace mucho.',
}
function dato(p: Partida, temas: string[]) {
  const libres = Object.keys(DATOS).filter(k => !p.vistos.includes('dato:' + k)), k = temas.find(t => libres.includes(t)) ?? libres[Math.floor(Math.random() * libres.length)]
  if (!k) return ''
  p.vistos.push('dato:' + k); return DATOS[k]
}

// Lo que puede pasarle al mar entre una generación y otra.
const EVENTOS: { titulo: string; txt: string; ok: (p: Partida) => boolean; hacer: (p: Partida) => void }[] = [
  { titulo: 'Hambre en el fondo', txt: 'Una fumarola se apagó para siempre. Las que vivían de ella tendrán que buscar otra.', ok: p => p.amb.fum.length > 2, hacer: p => p.amb.fum.splice(Math.floor(Math.random() * p.amb.fum.length), 1) },
  { titulo: 'Fuego nuevo', txt: 'La roca se abrió en otro lugar: nació una fumarola nueva.', ok: p => p.amb.fum.length < 6, hacer: p => p.amb.fum.push([azar(-30, 30), azar(-2, 20)]) },
  { titulo: 'La era del hielo', txt: 'Llega una época fría: el agua helada sube por la ladera.', ok: p => p.amb.frioZ > 14, hacer: p => { p.amb.frioZ -= 7 } },
  { titulo: 'Aguas tibias', txt: 'El mar se entibia: el hielo del fondo retrocede.', ok: p => p.amb.frioZ < 33, hacer: p => { p.amb.frioZ += 6 } },
  { titulo: 'El ácido avanza', txt: 'El ácido se expande por el fondo.', ok: p => p.acidos.length < 12, hacer: p => { p.acidos.forEach(a => { a.r0 *= 1.2 }); const r = azar(2.5, 4.5); p.acidos.push({ x: azar(-30, 30), z: azar(-30, 35), r, r0: r, fase: azar(0, 7) }) } },
  { titulo: 'Tiempo de nubes', txt: 'Nubes espesas cubren el cielo: llega menos luz.', ok: p => p.amb.luz > 0.6, hacer: p => { p.amb.luz = Math.max(0.5, p.amb.luz - 0.3) } },
  { titulo: 'Sol abrasador', txt: 'El cielo se despeja: la luz llega con fuerza, y quema más.', ok: p => p.amb.luz < 1.4, hacer: p => { p.amb.luz = Math.min(1.5, p.amb.luz + 0.3) } },
  { titulo: 'La plaga de cazadoras', txt: 'Las cazadoras se multiplican sin control: el mar se llena de bocas.', ok: p => p.lin.some((L, k) => k && !L.extinta && L.pool.some(g => g.membrana >= 0.5)), hacer: p => { const ks = p.lin.map((_, k) => k).filter(k => k && !p.lin[k].extinta && p.lin[k].pool.some(g => g.membrana >= 0.5)); p.amb.plaga = ks[Math.floor(Math.random() * ks.length)] } },
  { titulo: 'El virus', txt: 'Algo nuevo viaja por el agua: un virus. No se ve, pero se pasa de célula en célula.', ok: p => p.gen >= 2, hacer: p => { p.amb.virus = true } },
  { titulo: 'Las tormentas', txt: 'Vienen tiempos de tormenta: las olas golpean más fuerte.', ok: p => p.amb.ola < 1.8, hacer: p => { p.amb.ola += 0.4 } },
]

// Lo que cada capítulo le pide al linaje (el mundo, no un manual).
const RETOS: Record<string, string> = {
  'Hambre en el fondo': 'Se apagó una fuente de comida. Encuentra otra.', 'Fuego nuevo': 'Hay un fuego nuevo en el fondo: comida y peligro.', 'La era del hielo': 'El hielo sube. Que tu linaje no se congele.',
  'Aguas tibias': 'El hielo retrocede: hay mar nuevo que explorar.', 'El ácido avanza': 'El ácido se extiende. Esquívalo… o aguántalo.', 'Tiempo de nubes': 'Llega poca luz. Lo verde la pasará mal.',
  'Sol abrasador': 'El sol quema más que nunca en la orilla.', 'Las tormentas': 'Las olas arrastran a la arena. Lejos de la orilla.', 'La plaga de cazadoras': 'El mar está lleno de bocas. Sobrevive.',
  'El virus': 'Algo invisible mata a las que se parecen.', 'El gran envenenamiento': 'El oxígeno envenena. Encuentra cómo vivir con él.', 'El primer cuerpo': 'Aprende a moverte siendo muchas.',
}
const NUEVAS: [string, string, number][] = [['violeta', 'violetas', 0xb48cff], ['dorada', 'doradas', 0xffd04a], ['turquesa', 'turquesas', 0x40e0c0], ['rosada', 'rosadas', 0xff9ad5], ['gris', 'grises', 0xb0b8c0], ['verde agua', 'verde agua', 0x8fffb0]]

export function saltar(p: Partida, v: Vida) {
  const antes = { ...v.yo.g }, causas: string[] = [], eco: string[] = [], mar: string[] = [], temas: string[] = []
  p.amb.plaga = undefined; p.amb.virus = false
  const div = v.yoHab.divisiones, vivasDe = (k: number) => v.cels.filter(c => c.lin === k)
  const L0 = p.lin[0], mias = vivasDe(0)
  if (div || mias.length) {
    causas.push(div ? `Te dividiste ${div === 1 ? 'una vez' : `${div} veces`}. Ninguna hija es copia exacta: cada una nació un poco distinta, al azar.` : 'Tú no te dividiste, pero tus hermanas sí: tu linaje siguió por ellas.')
    const muertas = Object.values(v.bajas[0]).reduce((a, b) => a + b, 0), top = mayor(v.bajas[0]), sel0 = seleccion(v.todas[0], mias.map(c => c.g)), gs = top && SALVA[top], ds = gs && mias.length ? media(mias.map(c => c.g))[gs] - media(v.todas[0])[gs] : 0
    // si el rasgo que salva de esa muerte quedó más marcado en las sobrevivientes, eso es selección (aunque no sea la mayor diferencia)
    const sel = gs && (gs === 'tamano' ? Math.abs(ds) > 0.02 : ds > 0.01) ? { gen: gs, d: ds } : sel0
    const rasgo = sel && (sel.gen === 'tamano' && sel.d < 0 ? 'cuerpos más chicos' : MAS[sel.gen])
    if (!muertas) causas.push('No murió ninguna: todas heredan, y nada se seleccionó.')
    else if (sel && SALVA[top!] === sel.gen) { causas.push(`Murieron ${muertas}, la mayoría por ${CAUSA[top!]}. Las que quedaron tenían ${rasgo}: por eso sobrevivieron. Eso es la selección natural.`); temas.push('seleccion') }
    else {
      const sinDefensa = gs && gs !== 'tamano' && media(v.todas[0])[gs] < 0.02 && !p.vistos.includes('sinDefensa') && p.vistos.push('sinDefensa') ? ' Ninguna tenía con qué defenderse de eso: la selección solo puede elegir entre lo que ya existe.' : ''
      causas.push(`Murieron ${muertas}, la mayoría por ${CAUSA[top!]}.${sinDefensa}${sel ? ` Por pura suerte, las que quedaron tenían ${rasgo}.` : ''}`)
      if (sel) temas.push('deriva')
    }
    if (top === 'sol') temas.push('sol')
    if (v.yoHab.sexo) { causas.push(`Te juntaste ${v.yoHab.sexo === 1 ? 'una vez' : `${v.yoHab.sexo} veces`} con una hermana: esas hijas mezclaron lo de dos madres.`); temas.unshift('sexo') }
    const rg = v.regalos.find(x => x.lin === 0 && mias.some(c => c.g[x.gen] >= 0.05))
    if (rg) { causas.push(`Un virus le dejó a una de tus células ${DOC[rg.gen]}, robado de ${rg.de === 0 ? 'tu propio linaje' : 'las ' + p.lin[rg.de].plural}. Ahora es parte de tu linaje.`); temas.unshift('virusgen') }
    if (v.bajas[0].virus) { causas.push(`El virus mató a ${v.bajas[0].virus}. Se contagiaba entre las que se parecían: las más distintas resistieron.`); temas.unshift('virus') }
    const nov = v.novedades.find(n => n.lin === 0)
    if (nov) {
      const vive = mias.some(c => c.g[nov.gen] >= 0.05)
      causas.push(`Una mutación al azar hizo nacer a una hija con ${DOC[nov.gen]}. ${vive ? 'Sobrevivió: ahora parte de tu linaje lo tiene.' : 'Murió sin dejar hijas: así se pierden casi todas las mutaciones.'}`)
      temas.push(vive ? 'mutacion' : 'mutacion')
    }
    if (v.estres[0] >= 2) { causas.push(`${v.estres[0]} de tus hijas nacieron en lugares duros: allí se muta más, pero al azar.`); temas.push('estres') }
    if (mias.length) {
      L0.pool = muestra(mias.map(c => ({ ...c.g })), 20)
      // pasan ~300 millones de años: lo nuevo que sobrevivió se esparce por el linaje. Si sirve para lo que viviste
      // se esparce casi a todas; si no, solo a algunas.
      const h = v.yoHab, cazadas = v.bajas[0].tragada ?? 0, sirve: Partial<Record<keyof Genes, boolean>> = { abrigo: h.frio > 8, pigmento: h.sol > 5, termo: h.calor > 4, clorofila: h.luz > 25, ocelo: h.luz > 25, flagelo: h.movido > 250, quimio: h.movido > 250, membrana: h.contacto > 5 || h.engullido > 0 || cazadas >= 3, coraza: h.acido > 4 || cazadas >= 3, adhesion: h.contacto > 5 || div > 3, respira: p.oxidado }
      for (const k of claves(L0.genes)) {
        const con = mias.filter(c => c.g[k] >= 0.05 && antes[k] < 0.05); if (!con.length) continue
        for (const g of L0.pool) if (g[k] < 0.05 && Math.random() < (sirve[k] ? 0.85 : 0.4)) g[k] = con[0].g[k]
      }
      L0.genes = media(L0.pool)
    }
  }

  // rasgos que pasaron de una especie a otra (tragada sin digerir, o al rozarse)
  const nuevo = (x: { lin: number; de: number; gen: keyof Genes; como: string }) => p.lin[x.lin].genes[x.gen] < p.lin[x.de].genes[x.gen] * (x.como === 'tragada' ? 0.6 : 0.35) - 0.02
  const pr = v.prestamos.find(x => x.lin === 0 && div && nuevo(x)) ?? v.prestamos.find(x => x.lin !== 0 && !p.lin[x.lin].extinta && nuevo(x))
  if (pr) {
    const L = p.lin[pr.lin], de = p.lin[pr.de], val = de.genes[pr.gen] * (pr.como === 'tragada' ? 0.6 : 0.35)
    for (const g of L.pool) g[pr.gen] = Math.max(g[pr.gen], val)
    L.genes = media(L.pool)
    const quien = pr.lin === 0 ? 'Tu linaje' : `Las ${L.plural}`, se = pr.lin === 0 ? 'se quedó' : 'se quedaron', aquella = pr.de === 0 ? 'una de tus células' : `una ${de.nombre}`
    const t = pr.como === 'tragada' ? `${quien} ${pr.lin === 0 ? 'se tragó' : 'se tragaron'} a ${aquella} sin digerirla, y ${se} con ${DOC[pr.gen]}.` : `Al rozarse con ${pr.de === 0 ? 'tus células' : 'las ' + de.plural}, ${quien.toLowerCase()} ${se} con ${DOC[pr.gen]}.`
    ;(pr.lin === 0 ? causas : eco).push(t); temas.push(pr.como === 'tragada' ? (pr.gen === 'clorofila' ? 'cloro' : 'mito') : 'roce')
  }

  const notas: string[] = []
  p.lin.forEach((L, k) => {
    if (L.extinta || !k) return
    const vivas = vivasDe(k)
    if (!vivas.length) {
      L.extinta = true; L.n = 0; L.muere = p.gen
      eco.push(`Las ${L.plural} se extinguieron por ${CAUSA[mayor(v.bajas[k]) ?? 'hambre']}. No volverán.`); temas.push('extincion')
      return
    }
    const antesL = L.genes
    L.pool = muestra(vivas.map(c => ({ ...c.g })), 20); L.genes = media(L.pool); L.n = Math.max(2, Math.min(20, vivas.length))
    const nueva = claves(L.genes).find(g => antesL[g] < 0.05 && L.pool.filter(x => x[g] >= 0.05).length >= L.pool.length * 0.3)
    if (nueva) notas.push(`Las ${L.plural}: a algunas les apareció por azar ${DOC[nueva]}, y se esparció.`)
    else { const s = seleccion([antesL], L.pool); if (s && Math.abs(s.d) > 0.08) notas.push(`Entre las ${L.plural} sobrevivieron más las de ${s.gen === 'tamano' && s.d < 0 ? 'cuerpos más chicos' : MAS[s.gen]}.`) }
  })
  eco.push(...notas.sort(() => Math.random() - 0.5).slice(0, 2))
  L0.n = Math.max(4, Math.min(20, mias.length)) + (v.premio ? 3 : 0) // mismas reglas que las demás especies
  if (v.premio) causas.push('Cumpliste el reto: tu linaje prosperó y empieza con más células.')

  // el caos llega: desde la generación 2, a algunas de una especie les aparece por azar la membrana para tragar
  const caza = (L: Linaje) => L.pool.some(g => g.membrana >= 0.5)
  const candidatas = p.lin.map((_, k) => k).filter(k => !p.lin[k].extinta && (k || div))
  if (p.gen >= 2 && !p.caos && !p.lin.some(L => !L.extinta && caza(L)) && Math.random() < 0.5 && candidatas.length) {
    const k = candidatas[Math.floor(Math.random() * candidatas.length)], L = p.lin[k]
    p.caos = true
    for (const g of L.pool.slice(0, Math.ceil(L.pool.length / 3))) { g.membrana = 0.55; g.tamano = Math.min(2.5, g.tamano + 0.3) }
    L.genes = media(L.pool)
    const t = `por azar nacieron células capaces de tragarse a otras. Se acabó la calma.`
    if (k) eco.push(`Entre las ${L.plural}, ${t}`); else causas.push(`Entre tus hijas, ${t}`)
    temas.unshift('caza')
  }

  // una especie numerosa puede partirse en dos
  const vivasL = p.lin.filter(L => !L.extinta).length
  for (let k = 1; k < p.lin.length && vivasL < B.especiacion.max; k++) {
    const L = p.lin[k]
    if (p.gen < 2 || L.extinta || L.n < B.especiacion.minimo || Math.random() > B.especiacion.prob) continue
    const libre = NUEVAS.find(n => !p.lin.some(o => o.nombre === n[0])); if (!libre) break
    const gen = claves(L.genes)[Math.floor(Math.random() * 13)], R = (B.rangos as any)[gen][1]
    const pool = L.pool.slice(0, Math.ceil(L.pool.length / 2)).map(g => ({ ...g, [gen]: Math.min(R, g[gen] + 0.3) }))
    const casa = azar(-30, 32), mitad = Math.floor(L.n / 2); L.n -= mitad
    p.lin.push({ nombre: libre[0], plural: libre[1], color: libre[2], genes: media(pool), pool, n: mitad, extinta: false, casa, nace: p.gen + 1, padre: k, muere: 0 })
    eco.push(`Un grupo de ${L.plural} quedó aislado ${casa < -20 ? 'en la orilla' : casa < -4 ? 'en el agua media' : casa < 24 ? 'en lo oscuro' : 'en el fondo'} y cambió tanto que ya es otra especie: las ${libre[1]}.`); temas.push('especie')
    break
  }

  // el oxígeno: lo sueltan las células verdes, y cuando se junta mucho, cambia el mundo
  const vivasLin = p.lin.filter(L => !L.extinta)
  const antesO = p.oxigeno
  if (p.oxidado) p.oxNivel = Math.min(1, p.oxNivel + 0.25) // el oxígeno se acumula de a poco, capítulo a capítulo
  p.oxigeno += vivasLin.reduce((s, L) => s + L.genes.clorofila * 0.5 * Math.min(1, L.n / 8), 0)
  let granCambio = false
  if (!p.oxidado && p.oxigeno >= B.oxigeno.umbral) {
    p.oxidado = granCambio = true; p.oxNivel = 0.3; p.capitulo = 'El gran envenenamiento'; p.amb.frioZ = Math.max(8, p.amb.frioZ - 10)
    mar.push('Las células verdes llenaron el mar de oxígeno. Para casi todas es veneno: solo el barro del fondo quedó libre de él. Y el planeta se enfría: el hielo sube.')
    const otras = vivasLin.filter(L => L !== L0), L = otras.sort((a, b) => b.genes.respira - a.genes.respira)[0]
    if (L) { for (const g of L.pool.slice(0, Math.ceil(L.pool.length / 3))) g.respira = Math.max(g.respira, 0.4); L.genes = media(L.pool); mar.push(`Entre las ${L.plural}, unas pocas ya sabían usarlo.`) }
    temas.unshift('oxigeno')
  } else if (!p.oxidado && antesO < 0.25 && p.oxigeno >= 0.25) mar.push('Las células verdes sueltan un gas nuevo al comer luz: oxígeno. De a poco, se acumula.')

  // con oxígeno, quien sabe usarlo puede pasarle ese truco a otras al rozarse (las bacterias se pasan genes así)
  if (p.oxidado && mias.length && L0.pool.every(g => g.respira < 0.2) && Math.random() < 0.5) {
    const de = vivasLin.find(L => L !== L0 && L.genes.respira >= 0.2)
    if (de) { for (const g of L0.pool.slice(0, Math.ceil(L0.pool.length / 3))) g.respira = 0.3; L0.genes = media(L0.pool); causas.push(`Al rozarse con las ${de.plural}, algunas de tus células se quedaron con su forma de usar el oxígeno.`); temas.unshift('roce') }
  }
  // el mar también cambia
  const posibles = EVENTOS.filter(e => e.ok(p) && e.titulo !== p.capitulo) // no se repite el mismo capítulo seguido
  if (!granCambio) { const e = posibles.length && Math.random() < 0.85 ? posibles[Math.floor(Math.random() * posibles.length)] : null; if (e) { e.hacer(p); mar.push(e.txt) }; p.capitulo = e ? e.titulo : 'El mar en calma' }
  p.reto = RETOS[p.capitulo] ?? (p.cuerpo ? 'Aprende a vivir siendo muchas.' : 'Crece. Que tu linaje sea más que tú.')

  // tu próxima célula: una de las que heredaron, al azar. Se compara con la de ahora.
  const extinto = mias.length === 0
  if (extinto) { L0.extinta = true; L0.muere = p.gen; temas.unshift('extincion') }
  // sigues en una descendiente al azar, aunque casi siempre en una de las que traen lo nuevo (son las que se esparcieron)
  const nuevas = (g: Genes) => claves(g).filter(k => g[k] >= 0.05 && antes[k] < 0.05).length
  const conNuevo = L0.pool.filter(g => nuevas(g) > 0)
  const de = conNuevo.length && Math.random() < 0.8 ? conNuevo : L0.pool, sig = { ...de[Math.floor(Math.random() * de.length)] }; p.sigYo = sig
  const cuerpo: string[] = []
  // Lo que viviste no te cambia directo, pero sí cambia quién sobrevive (y el estrés hace que los genes se copien peor).
  const h = v.yoHab, vivido: Partial<Record<keyof Genes, string>> = {
    abrigo: h.frio > 8 ? 'Pasaste mucho tiempo en el agua helada' : '', pigmento: h.sol > 5 ? 'Te expusiste mucho al sol de la orilla' : '',
    termo: h.calor > 4 ? 'Viviste pegada al calor de las fumarolas' : '', coraza: h.acido > 4 ? 'Cruzaste el ácido una y otra vez' : (v.bajas[0].tragada ?? 0) >= 3 ? 'Otras células se tragaron a muchas de tus hermanas' : '',
    clorofila: h.luz > 25 ? 'Pasaste mucho tiempo bajo la luz' : '', ocelo: h.luz > 25 ? 'Pasaste mucho tiempo entre luz y sombra' : '',
    flagelo: h.movido > 250 ? 'Nadaste muchísimo buscando comida' : '', quimio: h.hambre > 0 || h.movido > 250 ? 'Pasaste hambre buscando comida' : '',
    membrana: h.contacto > 5 ? 'Te rozaste una y otra vez con otras células' : (v.bajas[0].tragada ?? 0) >= 3 ? 'Otras células se tragaron a muchas de tus hermanas' : '', boca: h.engullido > 0 ? 'Aprendiste a tragar a otras' : '',
    adhesion: h.contacto > 5 || h.divisiones > 3 ? 'Viviste rodeada de tus hermanas' : '', respira: p.oxidado ? 'El oxígeno llenó el agua donde vivías' : '',
  }
  let nuevos = 0 // el primer cambio se cuenta largo; los demás, cortos
  for (const k of claves(sig)) {
    const a = antes[k], b = sig[k], por = vivido[k]
    if (a < 0.05 && b >= 0.05) cuerpo.unshift(nuevos++ ? `Y además le salió ${CUERPO[k]}.` : por
      ? `¡Wow! ${por}. Eso estresó a tus células, copiaron peor sus genes… y a una de tus descendientes le salió ${CUERPO[k]}. Las que la tenían aguantaron mejor. Veamos a dónde nos lleva esto…`
      : `¡Algo raro! Al copiarse, un gen salió distinto: a tu descendiente le salió ${CUERPO[k]}. Nadie sabe todavía si sirve para algo. Veamos a dónde nos lleva esto…`)
    else if (a >= 0.05 && b < 0.05) cuerpo.push(`Ya no tienes ${CUERPO[k]}: mantenerlo costaba energía y no te estaba sirviendo.`)
    else if (Math.abs(b - a) > 0.06 && k !== 'tamano' && b > a && por) cuerpo.push(`Más ${CUERPO[k]}: ${por.toLowerCase()}, y ahí sobrevivían las que tenían más.`)
    else if (Math.abs(b - a) > 0.06) cuerpo.push(k === 'tamano' ? (b > a ? 'Eres más grande.' : 'Eres más chica.') : `${b > a ? 'Más' : 'Menos'}: ${CUERPO[k]}.`)
  }
  // pasa el tiempo
  const paso = Math.round(v.edad) // el reloj ya corrió en vivo (1 segundo ≈ 1 millón de años)

  // ¿nació un cuerpo de muchas células?
  // las hijas pegadas dejan de separarse. El tiempo no obliga a nada: si tu linaje nunca se pega, sigue siendo célula (como las bacterias de hoy)
  const peg = v.yo.vivo ? v.yo.pegadas ?? 0 : 0; p.pegadas = peg
  if (peg && !p.cuerpo) causas.push(`Tu colonia llegó a ${peg + 1} células pegadas. Tus descendientes siguen pegándose así.`)
  const multicelular = p.cuerpoNuevo && !extinto; p.cuerpoNuevo = false // el cuerpo nació en vivo durante esta generación
  let forma = ''
  if (multicelular) {
    forma = p.cuerpo!
    // no fuiste la única: otras especies también se juntan, y una se vuelve cazadora
    const otras = p.lin.filter((L, k) => k && !L.extinta && !L.forma).sort(() => Math.random() - 0.5).slice(0, 2)
    otras.forEach((L, i) => { if (i === 0) for (const g of L.pool) { g.membrana = Math.max(g.membrana, 0.6); g.tamano = Math.max(g.tamano, 0.9) } L.receta = recetaDe(L.genes); if (i === 0) L.receta.frente = 'boca'; L.forma = familia(L.receta); L.genes = media(L.pool); L.n = Math.min(L.n, 8); eco.push(`No fuiste la única: las ${L.plural} también se volvieron cuerpo (${FORMAS[L.forma].nombre.toLowerCase()})${i === 0 ? ', y comen lo que tocan' : ''}.`) })
    for (const g of L0.pool) g.adhesion = Math.max(g.adhesion, 0.6)
    L0.genes = media(L0.pool); p.sigYo = { ...L0.pool[0] }
    p.capitulo = 'El primer cuerpo'; p.reto = RETOS['El primer cuerpo']; temas.length = 0
  }
  // el cuerpo también cambia: la receta se copia con errores, y lo que viviste decide qué errores se quedan
  const sesgoDe = (h: typeof v.yoHab, b: Record<string, number>): Sesgo => {
    const t = b.tragada ?? 0
    return { pata: h.barro / 10, pinza: h.engullido / 3, boca: h.engullido / 3, aleta: h.movido / 300 + h.hambre * 0.5, cola: h.movido / 300, cilio: h.hambre * 0.3,
      piel: t / 3 + h.acido / 4, ancho: t / 4, veneno: t / 5, ojo: h.luz / 25, verde: h.luz / 25, antena: h.oscuro / 10 + h.hambre * 0.5, reserva: h.frio / 8 + h.hambre * 0.5, dup: h.absorbido / 400 }
  }
  const POR: [keyof Sesgo, string][] = [['pata', 'Pasaste mucho tiempo arrastrándote por el barro'], ['pinza', 'Viviste atrapando a otras'], ['boca', 'Viviste atrapando a otras'], ['aleta', 'Nadaste muchísimo buscando comida'], ['cola', 'Nadaste muchísimo buscando comida'], ['piel', 'Te atacaron una y otra vez'], ['ancho', 'Te atacaron una y otra vez'], ['veneno', 'Te atacaron una y otra vez'], ['ojo', 'Viviste bajo la luz'], ['verde', 'Viviste bajo la luz'], ['antena', 'Viviste en la oscuridad'], ['reserva', 'Pasaste frío y hambre'], ['dup', 'Comiste muchísimo']]
  if (p.cuerpo && p.receta && !multicelular && !extinto) {
    const sg = sesgoDe(v.yoHab, v.bajas[0]), fuerte = Math.max(0, ...Object.values(sg).map(x => x ?? 0))
    const m = mutarReceta(p.receta, sg, Math.random() < 0.4 + 0.3 * Math.min(1, fuerte) ? (Math.random() < 0.3 ? 2 : 1) : 0)
    if (m.txt.length) {
      const antes = p.cuerpo, k0 = m.que[0], por = (sg[k0] ?? 0) >= 1 ? POR.find(([k]) => k === k0)?.[1] : undefined
      p.receta = m.r; p.cuerpo = familia(m.r); L0.forma = p.cuerpo
      cuerpo.unshift(...m.txt.map((t, i) => i ? `Y además ${t}.` : por ? `¡Wow! ${por}. Al copiarse la receta de tu cuerpo salió un error… y a tus descendientes ${t}. Ahí, las que lo tenían sobrevivieron mejor.` : `¡Algo raro! Al copiarse la receta de tu cuerpo salió un error: a tus descendientes ${t}. Nadie sabe todavía si sirve para algo…`))
      if (p.cuerpo !== antes) cuerpo.unshift(`Ya no eres ${FORMAS[antes].nombre.toLowerCase()}: tu cuerpo se convirtió en ${FORMAS[p.cuerpo].nombre.toLowerCase()}.`)
    }
  }
  // las demás especies con cuerpo también cambian, con las mismas reglas
  p.lin.forEach((L, k) => { if (!k || L.extinta || !L.forma || !L.receta) return; const sg = sesgoDe(v.hab[k], v.bajas[k]); const m = mutarReceta(L.receta, sg, Math.random() < 0.5 ? 1 : 0); if (m.txt.length) { const a = L.forma; L.receta = m.r; L.forma = familia(m.r); if (L.forma !== a) eco.push(`Las ${L.plural} cambiaron de cuerpo: ahora son ${FORMAS[L.forma].nombre.toLowerCase()}.`) } })
  const d = forma ? FORMAS[p.cuerpo!].dato : dato(p, temas)
  p.historia.push({ gen: p.gen, texto: [...causas, ...eco, ...mar], fin: v.fin })
  p.gen++
  return { antes, causas, eco, mar, multicelular, forma, extinto, paso, dato: d, cuerpo: cuerpo.length ? cuerpo : ['Tu linaje casi no cambió. Cuando a una especie le va bien donde vive, los cambios no se quedan: las cianobacterias siguen casi iguales desde hace más de 2.000 millones de años.'] }
}

// En qué se está convirtiendo tu linaje.
export function especie(p: Partida) {
  if (p.cuerpo) { const g = p.lin[0].genes, extra: [number, string][] = [[g.flagelo, 'que nada'], [g.clorofila, 'verde que come luz'], [g.coraza, 'acorazada'], [g.membrana, 'que traga'], [g.ocelo, 'con ojos']]; const e = extra.sort((a, b) => b[0] - a[0])[0]; return FORMAS[p.cuerpo].nombre + (e[0] > 0.25 ? ' ' + e[1] : '') }
  const g = p.lin[0].genes, r: [number, string][] = [
    [g.clorofila, 'célula verde que vive de la luz'], [g.membrana + g.boca, 'cazadora que traga a otras células'],
    [g.flagelo - 0.1, 'nadadora veloz'], [g.adhesion * 1.5, 'colonia de células pegadas'],
    [g.quimio, 'rastreadora química'], [g.ocelo, 'célula que siente la luz'], [g.tamano - 0.6, 'célula grande'],
    [g.termo, 'amante del calor'], [g.abrigo, 'habitante del frío'], [g.coraza, 'célula acorazada'], [g.pigmento, 'célula oscura que resiste el sol'], [g.respira, 'célula que respira oxígeno'],
  ]
  r.sort((a, b) => b[0] - a[0])
  return r[0][0] < 0.25 ? 'Sigue siendo una célula simple, como al principio' : cap(r[0][1]) + (r[1][0] > 0.25 ? ' y ' + r[1][1] : '')
}
