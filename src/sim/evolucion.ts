// El salto de generación. Las habilidades no se eligen: aparecen por mutación al azar,
// y los hábitos deciden si se quedan, crecen o se pierden. Lo mismo vale para las otras especies.
// También cambia el mar, nacen especies nuevas y otras se extinguen.
import B from '../datos/balance.json'
import { azar, type Partida, type Vida, type Genes, type Habitos, type Linaje } from './mundo'

export const NOMBRE: Record<keyof Genes, string> = {
  tamano: 'Tamaño', flagelo: 'Flagelo (cola para nadar)', quimio: 'Sensores químicos', clorofila: 'Clorofila (energía de la luz)',
  ocelo: 'Mancha ocular', membrana: 'Membrana flexible', boca: 'Boca', adhesion: 'Adhesión (vivir pegadas)',
  pigmento: 'Pigmento (protege del sol)', termo: 'Resistencia al calor', abrigo: 'Resistencia al frío', coraza: 'Pared dura',
}
// Cada rasgo dicho con artículo, para la narración.
const DOC: Record<keyof Genes, string> = {
  tamano: 'un cuerpo más grande', flagelo: 'una cola para nadar', quimio: 'una forma de oler la comida', clorofila: 'un verde que come luz',
  ocelo: 'una mancha que siente la luz', membrana: 'una membrana capaz de envolver', boca: 'una abertura para tragar', adhesion: 'una piel pegajosa',
  pigmento: 'un color que protege del sol', termo: 'una química que aguanta el calor', abrigo: 'una química que aguanta el frío', coraza: 'una pared dura',
}
const VENTAJA: Record<keyof Genes, string> = {
  tamano: 'las grandes guardaban más energía', flagelo: 'las que nadaban mejor comían primero', quimio: 'las que olían de lejos comían más',
  clorofila: 'la luz les daba de comer', ocelo: 'encontraban mejores lugares', membrana: 'podían tragarse a otras', boca: 'tragaban más rápido',
  adhesion: 'juntas se protegían', pigmento: 'el sol las quemaba menos', termo: 'comían junto al fuego sin morir', abrigo: 'el frío ya no las mataba', coraza: 'cruzaban el ácido',
}
// Nacer bajo estrés: las hijas mutan más, y lo más probable es que les aparezca la defensa contra ese estrés.
const DEFENSA: Record<string, keyof Genes> = { sol: 'pigmento', acido: 'coraza', frio: 'abrigo', calor: 'termo' }
const DONDE: Record<string, string> = { sol: 'bajo el sol', acido: 'dentro del ácido', frio: 'en el hielo', calor: 'junto al fuego' }
function estres(g: Genes, cuenta: Record<string, number>, tu: boolean): string[] {
  const out: string[] = []
  for (const [lugar, n] of Object.entries(cuenta)) {
    const gen = DEFENSA[lugar], [, max] = (B.rangos as any)[gen], antes = g[gen]
    if (Math.random() < Math.min(0.85, 0.25 * n)) g[gen] = Math.min(max, Math.max(0.2, g[gen] + 0.08 * n))
    else continue
    if (tu) out.push(`${n >= 2 ? `${Math.round(n)} de tus hijas nacieron` : 'Una de tus hijas nació'} ${DONDE[lugar]}: ${n >= 2 ? 'mutaron' : 'mutó'} más, y ${antes < 0.05 ? `les apareció ${DOC[gen]}` : `${el(DOC[gen])} se hizo más fuerte`}.`)
    else out.push(`${DONDE[lugar]}: ${antes < 0.05 ? `les apareció ${DOC[gen]}` : `${el(DOC[gen])} se hizo más fuerte`}`)
  }
  return out
}
const cap = (t: string) => t[0].toUpperCase() + t.slice(1)
const el = (t: string) => t.replace(/^un /, 'el ').replace(/^una /, 'la ')

// Cuánto empujó cada hábito a cada rasgo (0 = nada, 1 = mucho). k reparte los hábitos de una especie entre sus individuos.
function impulsos(h: Habitos, k = 1): Record<keyof Genes, number> {
  const f = (x: number) => Math.min(1.5, x / k)
  return {
    tamano: f(h.absorbido / 500 + h.engullido * 0.1), flagelo: f(h.movido / 400), quimio: f(h.absorbido / 700 + h.movido / 1200),
    clorofila: f(h.luz / 80), ocelo: f(h.luz / 160 + h.movido / 1000), membrana: f(h.contacto / 15), boca: f(h.engullido / 4), adhesion: f(h.cerca / 200),
    pigmento: f(h.sol / 40), termo: f(h.calor / 6), abrigo: f(h.frio / 40), coraza: f(h.acido / 20),
  }
}

type Cambio = { gen: keyof Genes; tipo: 'aparece' | 'crece' | 'pierde'; util: boolean; d: number }
function evolucionar(g: Genes, h: Habitos, k: number, fuerza: number): Cambio[] {
  const imp = impulsos(h, k), cambios: Cambio[] = [], M = B.mutacion
  for (const gen of Object.keys(g) as (keyof Genes)[]) {
    if (gen === 'boca' && g.membrana < 0.5) continue // sin membrana flexible, no puede aparecer una boca
    const x = imp[gen], [a, b] = (B.rangos as any)[gen]
    if (g[gen] < 0.05) {
      if (Math.random() < M.base + M.porHabito * Math.min(1, x)) { g[gen] = 0.15; cambios.push({ gen, tipo: 'aparece', util: x > 0.3, d: 1 }) }
      continue
    }
    const antes = g[gen]
    g[gen] = Math.max(a, Math.min(b, g[gen] + B.ritmoEvolucion * fuerza * (x - 0.3) + (Math.random() - 0.5) * 0.04))
    const d = g[gen] - antes
    if (Math.abs(d) >= 0.05) cambios.push({ gen, tipo: d > 0 ? 'crece' : 'pierde', util: d > 0, d: Math.abs(d) })
  }
  return cambios.sort((a, b) => (b.tipo === 'aparece' ? 2 : b.d) - (a.tipo === 'aparece' ? 2 : a.d))
}
const contar = (c: Cambio, tu = false) =>
  c.tipo === 'aparece' ? `por azar apareció ${DOC[c.gen]}${c.util ? (tu ? ', y te sirvió' : ', y les sirvió') : ''}`
  : c.tipo === 'crece' ? (c.gen === 'tamano' ? `el cuerpo creció: ${VENTAJA.tamano}` : `${el(DOC[c.gen])} se fue marcando: ${VENTAJA[c.gen]}`)
  : (c.gen === 'tamano' ? 'el cuerpo se achicó: con poca comida, las chicas gastaban menos' : `${el(DOC[c.gen])} se fue borrando`)

// Lo que puede pasarle al mar entre una generación y otra.
const EVENTOS: { txt: string; ok: (p: Partida) => boolean; hacer: (p: Partida) => void }[] = [
  { txt: 'Una fumarola se apagó para siempre. Las que vivían de ella tendrán que buscar otra.', ok: p => p.amb.fum.length > 2, hacer: p => p.amb.fum.splice(Math.floor(Math.random() * p.amb.fum.length), 1) },
  { txt: 'La roca se abrió en otro lugar: nació una fumarola nueva.', ok: p => p.amb.fum.length < 6, hacer: p => p.amb.fum.push([azar(-30, 30), azar(-2, 20)]) },
  { txt: 'Llega una época fría: el agua helada sube por la ladera.', ok: p => p.amb.frioZ > 14, hacer: p => { p.amb.frioZ -= 7 } },
  { txt: 'El mar se entibia: el hielo del fondo retrocede.', ok: p => p.amb.frioZ < 33, hacer: p => { p.amb.frioZ += 6 } },
  { txt: 'El ácido se expande por el fondo.', ok: p => p.acidos.length < 12, hacer: p => { p.acidos.forEach(a => { a.r0 *= 1.2 }); const r = azar(2.5, 4.5); p.acidos.push({ x: azar(-30, 30), z: azar(-30, 35), r, r0: r, fase: azar(0, 7) }) } },
  { txt: 'Nubes espesas cubren el cielo: llega menos luz.', ok: p => p.amb.luz > 0.6, hacer: p => { p.amb.luz = Math.max(0.5, p.amb.luz - 0.3) } },
  { txt: 'El cielo se despeja: la luz llega con fuerza, y quema más.', ok: p => p.amb.luz < 1.4, hacer: p => { p.amb.luz = Math.min(1.5, p.amb.luz + 0.3) } },
  { txt: 'Vienen tiempos de tormenta: las olas golpean más fuerte.', ok: p => p.amb.ola < 1.8, hacer: p => { p.amb.ola += 0.4 } },
]

const NUEVAS: [string, string, number][] = [['violeta', 'violetas', 0xb48cff], ['dorada', 'doradas', 0xffd04a], ['turquesa', 'turquesas', 0x40e0c0], ['rosada', 'rosadas', 0xff9ad5], ['gris', 'grises', 0xb0b8c0], ['verde agua', 'verde agua', 0x8fffb0]]

export function saltar(p: Partida, v: Vida) {
  const antes = { ...p.lin[0].genes }, causas: string[] = [], eco: string[] = [], mar: string[] = []
  const div = v.yoHab.divisiones
  if (div) {
    causas.push(`Te dividiste ${div === 1 ? 'una vez' : `${div} veces`}: tu cuerpo pasa a tus hijas.`)
    const porEstres = estres(p.lin[0].genes, v.estres[0], true)
    causas.push(...porEstres, ...evolucionar(p.lin[0].genes, v.yoHab, 1, Math.min(1.2, 0.4 + 0.2 * div)).slice(0, 2 - Math.min(1, porEstres.length)).map(c => cap(contar(c, true)) + '.'))
  } else causas.push('No dejaste hijas: tu linaje sigue igual que antes.')

  // rasgos que pasaron de una especie a otra
  const nuevo = (x: { lin: number; de: number; gen: keyof Genes; como: string }) => p.lin[x.lin].genes[x.gen] < p.lin[x.de].genes[x.gen] * (x.como === 'tragada' ? 0.6 : 0.35) - 0.02
  const pr = v.prestamos.find(x => x.lin === 0 && div && nuevo(x)) ?? v.prestamos.find(x => x.lin !== 0 && !p.lin[x.lin].extinta && nuevo(x))
  if (pr) {
    const g = p.lin[pr.lin].genes, de = p.lin[pr.de]
    g[pr.gen] = Math.max(g[pr.gen], de.genes[pr.gen] * (pr.como === 'tragada' ? 0.6 : 0.35))
    const quien = pr.lin === 0 ? 'Tu linaje' : `Las ${p.lin[pr.lin].plural}`, se = pr.lin === 0 ? 'se quedó' : 'se quedaron', aquella = pr.de === 0 ? 'una de tus células' : `una ${de.nombre}`
    const t = pr.como === 'tragada' ? `${quien} ${pr.lin === 0 ? 'se tragó' : 'se tragaron'} a ${aquella} sin digerirla, y ${se} con ${DOC[pr.gen]}.` : `Al rozarse con ${pr.de === 0 ? 'tus células' : 'las ' + de.plural}, ${quien.toLowerCase()} ${se} con ${DOC[pr.gen]}.`
    ;(pr.lin === 0 ? causas : eco).push(t)
  }

  const vivasDe = (k: number) => v.cels.filter(c => c.lin === k).length
  const notas: string[] = []
  p.lin.forEach((L, k) => {
    if (L.extinta || !k) return
    const vivas = vivasDe(k), h = v.hab[k]
    if (vivas === 0) {
      L.extinta = true; L.n = 0; L.muere = p.gen
      const porque = h.quemada > h.murio && h.quemada > h.hambre ? 'el fuego de las fumarolas' : h.murio > h.hambre ? 'otras aprendieron a tragárselas' : 'el hambre'
      eco.push(`Las ${L.plural} se extinguieron: ${porque}. No volverán.`)
      return
    }
    L.n = Math.max(2, Math.min(20, vivas))
    const e = estres(L.genes, v.estres[k], false)[0]; if (e) notas.push(`Las ${L.plural} que nacieron ${e}.`)
    const c = evolucionar(L.genes, h, Math.max(3, (L.n + vivas) / 2), 1)[0]
    if (c && (c.tipo === 'aparece' || c.d > 0.12)) notas.push(`Las ${L.plural}: ${contar(c)}.`)
  })
  eco.push(...notas.sort(() => Math.random() - 0.5).slice(0, 2))
  p.lin[0].n = Math.max(2, Math.min(8, vivasDe(0)))

  // el caos llega: desde la generación 2, a alguna especie le aparece por azar la membrana para tragar
  const candidatas = p.lin.map((_, k) => k).filter(k => !p.lin[k].extinta && (k || div))
  if (p.gen >= 2 && !p.caos && !p.lin.some(L => !L.extinta && L.genes.membrana >= 0.5) && Math.random() < (p.gen >= 3 ? 1 : 0.6) && candidatas.length) {
    const k = candidatas[Math.floor(Math.random() * candidatas.length)], L = p.lin[k]
    p.caos = true; L.genes.membrana = 0.55; L.genes.tamano = Math.min(2.5, L.genes.tamano + 0.3)
    const t = `por azar nació una célula capaz de tragarse a otra. Se acabó la calma.`
    if (k) eco.push(`Entre las ${L.plural}, ${t}`); else causas.push(`Entre tus hijas, ${t}`)
  }

  // una especie numerosa puede partirse en dos
  const vivasL = p.lin.filter(L => !L.extinta).length
  for (let k = 1; k < p.lin.length && vivasL < B.especiacion.max; k++) {
    const L = p.lin[k]
    if (p.gen < 2 || L.extinta || L.n < B.especiacion.minimo || Math.random() > B.especiacion.prob) continue
    const libre = NUEVAS.find(n => !p.lin.some(o => o.nombre === n[0])); if (!libre) break
    const g = { ...L.genes }, claves = Object.keys(g) as (keyof Genes)[], gen = claves[Math.floor(Math.random() * claves.length)]
    g[gen] = Math.min((B.rangos as any)[gen][1], g[gen] + 0.3)
    const casa = azar(-30, 32), mitad = Math.floor(L.n / 2); L.n -= mitad
    const nueva: Linaje = { nombre: libre[0], plural: libre[1], color: libre[2], genes: g, n: mitad, extinta: false, casa, nace: p.gen + 1, padre: k, muere: 0 }
    p.lin.push(nueva)
    eco.push(`Un grupo de ${L.plural} quedó aislado ${casa < -20 ? 'en la orilla' : casa < -4 ? 'en el agua media' : casa < 24 ? 'en lo oscuro' : 'en el fondo'} y cambió tanto que ya es otra especie: las ${libre[1]}.`)
    break
  }

  // el mar también cambia
  const posibles = EVENTOS.filter(e => e.ok(p))
  if (posibles.length && Math.random() < 0.85) { const e = posibles[Math.floor(Math.random() * posibles.length)]; e.hacer(p); mar.push(e.txt) }

  // ¿nació un cuerpo de muchas células?
  const g0 = p.lin[0].genes, multicelular = g0.adhesion >= 0.9 && vivasDe(0) >= 8 && div > 0
  p.historia.push({ gen: p.gen, texto: [...causas, ...eco, ...mar], fin: v.fin })
  p.gen++
  return { antes, causas, eco, mar, multicelular }
}

// En qué se está convirtiendo tu linaje.
export function especie(p: Partida) {
  const g = p.lin[0].genes, r: [number, string][] = [
    [g.clorofila, 'célula verde que vive de la luz'], [g.membrana + g.boca, 'cazadora que traga a otras células'],
    [g.flagelo - 0.1, 'nadadora veloz'], [g.adhesion * 1.5, 'colonia de células pegadas'],
    [g.quimio, 'rastreadora química'], [g.ocelo, 'célula que siente la luz'], [g.tamano - 0.6, 'célula grande'],
    [g.termo, 'amante del calor'], [g.abrigo, 'habitante del frío'], [g.coraza, 'célula acorazada'], [g.pigmento, 'célula oscura que resiste el sol'],
  ]
  r.sort((a, b) => b[0] - a[0])
  return r[0][0] < 0.25 ? 'Sigue siendo una célula simple, como al principio' : cap(r[0][1]) + (r[1][0] > 0.25 ? ' y ' + r[1][1] : '')
}
