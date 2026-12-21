// El salto de generación. Las habilidades no se eligen: aparecen por mutación al azar,
// y los hábitos deciden si se quedan, crecen o se pierden. Lo mismo vale para las otras especies.
import B from '../datos/balance.json'
import type { Partida, Vida, Genes, Habitos } from './mundo'

export const NOMBRE: Record<keyof Genes, string> = {
  tamano: 'Tamaño', flagelo: 'Flagelo (cola para nadar)', quimio: 'Sensores químicos (sentir nutrientes)', clorofila: 'Clorofila (energía de la luz)',
  ocelo: 'Mancha ocular (ver luz y sombra)', membrana: 'Membrana flexible (envolver a otras células)', boca: 'Boca', adhesion: 'Adhesión (quedarse pegada a sus clones)',
  pigmento: 'Pigmento (protege del sol)', termo: 'Resistencia al calor', abrigo: 'Resistencia al frío', coraza: 'Pared dura (resiste el ácido)',
}
// Cómo vivían (en tercera persona, como lo contaría un documental).
const HABITO: Record<keyof Genes, string> = {
  tamano: 'absorbían todo el alimento que encontraban', flagelo: 'nadaban largas distancias buscando comida', quimio: 'pasaban la vida rastreando nutrientes',
  clorofila: 'se quedaban en las aguas iluminadas', ocelo: 'iban y venían entre la luz y la sombra', membrana: 'se rozaban una y otra vez con otras células cuando tenían hambre',
  boca: 'envolvían a otras células', adhesion: 'se quedaban junto a sus hermanas',
  pigmento: 'se exponían al sol de la orilla', termo: 'vivían pegadas a las fumarolas', abrigo: 'bajaban al agua helada del fondo', coraza: 'cruzaban los charcos de ácido',
}
// Cada rasgo dicho con artículo, para la narración.
const DOC: Record<keyof Genes, string> = {
  tamano: 'el tamaño del cuerpo', flagelo: 'una cola para nadar', quimio: 'una forma de sentir los nutrientes en el agua', clorofila: 'un pigmento verde que convierte la luz en energía',
  ocelo: 'una pequeña mancha sensible a la luz', membrana: 'una membrana capaz de deformarse y envolver', boca: 'una abertura para tragar', adhesion: 'una superficie pegajosa',
  pigmento: 'un color oscuro que protege del sol', termo: 'una química que aguanta el calor', abrigo: 'una química que aguanta el frío', coraza: 'una pared dura',
}
const VENTAJA: Record<keyof Genes, string> = {
  tamano: 'las más grandes guardaban más energía', flagelo: 'las que nadaban mejor llegaban primero a la comida', quimio: 'las que sentían los nutrientes de lejos comían más',
  clorofila: 'las que sacaban energía de la luz no dependían de las fumarolas', ocelo: 'las que distinguían la luz encontraban mejores lugares',
  membrana: 'las que podían envolver a otras tenían una comida nueva', boca: 'las que tenían una abertura para comer engullían más rápido', adhesion: 'las que vivían pegadas se protegían entre ellas',
  pigmento: 'las que tenían color se quemaban menos', termo: 'las que aguantaban el calor comían junto a las fumarolas sin morir', abrigo: 'las que aguantaban el frío tenían esa agua para ellas solas', coraza: 'las de pared dura cruzaban el ácido sin deshacerse',
}

// Cuánto empujó cada hábito a cada rasgo (0 = nada, 1 = mucho). k reparte los hábitos de una especie entre sus individuos.
function impulsos(h: Habitos, k = 1): Record<keyof Genes, number> {
  const f = (x: number) => Math.min(1.5, x / k)
  return {
    tamano: f(h.absorbido / 500 + h.engullido * 0.1), flagelo: f(h.movido / 400), quimio: f(h.absorbido / 700 + h.movido / 1200),
    clorofila: f(h.luz / 80), ocelo: f(h.luz / 160 + h.movido / 1000), membrana: f(h.contacto / 15), boca: f(h.engullido / 4), adhesion: f(h.cerca / 90),
    pigmento: f(h.sol / 40), termo: f(h.calor / 6), abrigo: f(h.frio / 40), coraza: f(h.acido / 20),
  }
}

const PLURAL: Record<string, string> = { celeste: 'celestes', roja: 'rojas' }
const cap = (t: string) => t[0].toUpperCase() + t.slice(1)

function evolucionar(g: Genes, h: Habitos, k: number, fuerza: number, tu: boolean) {
  const imp = impulsos(h, k), causas: string[] = [], M = B.mutacion, quien = tu ? 'tus descendientes' : 'ellas'
  let primera = !tu
  for (const gen of Object.keys(g) as (keyof Genes)[]) {
    if (gen === 'boca' && g.membrana < 0.5) continue // sin membrana flexible, no puede aparecer una boca
    const x = imp[gen], [a, b] = (B.rangos as any)[gen]
    if (g[gen] < 0.05) {
      if (Math.random() < M.base + M.porHabito * Math.min(1, x)) {
        g[gen] = 0.15
        causas.push(`En alguna hija, por puro azar, apareció algo nuevo: ${DOC[gen]}. ${x > 0.3 ? `Como ${quien} ${HABITO[gen]}, resultó útil: ${VENTAJA[gen]}. Y se quedó.` : 'Nadie lo necesitaba, pero tampoco estorbaba, y pasó de madre a hija.'}`)
      }
      continue
    }
    const antes = g[gen]
    g[gen] = Math.max(a, Math.min(b, g[gen] + B.ritmoEvolucion * fuerza * (x - 0.3) + (Math.random() - 0.5) * 0.04))
    const d = g[gen] - antes
    const nom = gen === 'tamano' ? 'el cuerpo' : DOC[gen].replace(/^una? /, m => m === 'un ' ? 'el ' : 'la ')
    if (Math.abs(d) >= 0.04) causas.push(d > 0
      ? `${primera ? (primera = false, cap(quien)) : 'También ' + quien} ${HABITO[gen]}. ${cap(VENTAJA[gen])}, y así, ${d > 0.15 ? 'en pocas generaciones' : 'muy de a poco'}, ${nom} se ${gen === 'tamano' ? 'hizo más grande' : 'fue marcando'}.`
      : gen === 'tamano' ? 'La comida no alcanzaba para cuerpos grandes. Las más pequeñas gastaban menos y sobrevivían, y el cuerpo se fue achicando.' : `${cap(nom)} casi no se usaba, y mantener${/^la /.test(nom) ? 'la' : 'lo'} costaba energía. Generación tras generación, se fue borrando.`)
  }
  return causas
}

export function saltar(p: Partida, v: Vida) {
  const antes = { ...p.lin[0].genes }, eco: string[] = []
  const div = v.yoHab.divisiones
  const causas = div
    ? [`Antes de morir, tu célula se dividió ${div === 1 ? 'una vez' : `${div} veces`}. Sus hijas se llevaron su cuerpo, y la historia sigue a través de ellas. Pasan miles de generaciones.`, ...evolucionar(p.lin[0].genes, v.yoHab, 1, Math.min(1.2, 0.4 + 0.2 * div), true)]
    : ['Tu célula murió sin dejar hijas. Todo lo que vivió se perdió con ella. La historia sigue en una prima lejana, idéntica a como eras antes.']
  if (div && causas.length === 1) causas.push('Pasa el tiempo, pero el cuerpo de tu linaje apenas cambia. El mar todavía no le pide nada nuevo.')
  p.lin.forEach((L, k) => {
    if (L.extinta) return
    const vivas = v.cels.filter(c => c.lin === k).length, h = v.hab[k]
    if (k && vivas === 0) {
      L.extinta = true; L.n = 0
      const porque = h.quemada > h.murio && h.quemada > h.hambre ? 'El calor de las fumarolas, que antes las alimentaba, terminó quemando a las últimas' : h.murio > h.hambre ? 'Otras células aprendieron a envolverlas, y ya no alcanzaban a dividirse antes de ser tragadas' : 'La comida se volvió escasa, otras llegaban primero, y una a una se fueron apagando'
      eco.push(`Las células ${PLURAL[L.nombre] ?? L.nombre} ya no existen. ${porque}. Nunca volverán a nadar en este mar.`)
      return
    }
    L.n = Math.max(2, Math.min(k ? 20 : 8, vivas))
    if (!k) return
    const c = evolucionar(L.genes, h, Math.max(3, (L.n + vivas) / 2), 1, false)
    const suerte = vivas <= 2 ? 'Quedan muy pocas, aferradas a la vida.' : h.murio ? 'Muchas terminaron envueltas por otras, pero las que quedan siguen dividiéndose.' : h.hambre > vivas ? 'El hambre las diezmó, pero resisten.' : 'Prosperan en silencio.'
    eco.push(`Mientras tanto, las células ${PLURAL[L.nombre] ?? L.nombre}: ${suerte.toLowerCase()} ${c.length ? c.slice(0, 2).join(' ') : 'Su cuerpo sigue igual que al principio de todo.'}`)
  })
  // el caos llega: desde la generación 2, a alguna especie le aparece por azar la membrana flexible
  const vivasL = p.lin.map((L, k) => k).filter(k => !p.lin[k].extinta && (k || div))
  if (p.gen >= 2 && !(p as any).caos && !p.lin.some(L => !L.extinta && L.genes.membrana >= 0.5) && Math.random() < (p.gen >= 3 ? 1 : 0.6) && vivasL.length) {
    const k = vivasL[Math.floor(Math.random() * vivasL.length)], L = p.lin[k]
    ;(p as any).caos = true; L.genes.membrana = 0.55; L.genes.tamano = Math.min(2.5, L.genes.tamano + 0.3)
    const t = 'nació una célula con una membrana blanda, capaz de deformarse y rodear a otra más pequeña. Por primera vez, una célula puede comerse a otra. La calma del mar primitivo se acaba aquí.'
    if (k) eco.push(`Entonces ocurre algo que lo cambia todo. Entre las células ${PLURAL[L.nombre] ?? L.nombre}, por puro azar, ${t}`); else causas.push(`Entonces ocurre algo que lo cambia todo. Entre tus descendientes, por puro azar, ${t}`)
  }
  p.historia.push({ gen: p.gen, causas, eco, fin: v.fin })
  p.gen++
  return { antes, causas, eco }
}

// En qué se está convirtiendo tu linaje.
export function especie(p: Partida) {
  const g = p.lin[0].genes, r: [number, string][] = [
    [g.clorofila, 'célula verde que vive de la luz (camino a las plantas)'], [g.membrana + g.boca, 'depredadora que envuelve a otras células'],
    [g.flagelo - 0.1, 'nadadora veloz'], [g.adhesion * 1.5, 'colonia: sus células viven juntas (camino a lo multicelular)'],
    [g.quimio, 'rastreadora química'], [g.ocelo, 'célula que ve la luz'], [g.tamano - 0.6, 'célula grande que acumula energía'],
  ]
  r.sort((a, b) => b[0] - a[0])
  return r[0][0] < 0.25 ? 'Sigue siendo una célula simple, como al principio' : r[0][1] + (r[1][0] > 0.25 ? ', y ' + r[1][1] : '')
}
