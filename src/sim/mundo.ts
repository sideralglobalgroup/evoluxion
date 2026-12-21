// El "motor": la sopa primitiva. Todas las células parten iguales: absorben nutrientes y se dividen.
// Nadie puede comerse a nadie hasta que una mutación lo permita. No sabe nada de cómo se dibuja.
import B from '../datos/balance.json'
import { plano, ancho, cuenta, recetaDe, familia, mutarReceta, mezclarRecetas, type Forma, type Receta, type Pieza } from './cuerpo'

export type Genes = { tamano: number; flagelo: number; quimio: number; clorofila: number; ocelo: number; membrana: number; boca: number; adhesion: number; pigmento: number; termo: number; abrigo: number; coraza: number; respira: number }
export type Habitos = { barro: number; oscuro: number; absorbido: number; movido: number; luz: number; contacto: number; engullido: number; cerca: number; murio: number; hambre: number; divisiones: number; sexo: number; sol: number; calor: number; quemada: number; frio: number; acido: number }
export type Linaje = { nombre: string; plural: string; color: number; genes: Genes; n: number; extinta: boolean; casa: number; nace: number; padre: number; muere: number; pool: Genes[]; forma?: Forma; receta?: Receta; recs?: Receta[] }
export type Cel = { id: number; lin: number; x: number; z: number; dir: number; e: number; cd: number; yo: boolean; vivo: boolean; causa?: string; ck?: string; vx?: number; vz?: number; mengua?: number; virus?: number; pareja?: Genes; pegadas?: number; n?: number; crecT?: number; rec?: Receta; rk?: string; parejaRec?: Receta; acl?: Record<string, number>; yema?: boolean; meta?: Nutriente; gesta: number; g: Genes }
export type Nutriente = { x: number; z: number; vx: number; vz: number; t: number; m?: number } // m: tamaño del bocado
export type Resto = { id: number; x: number; z: number; t: number; n: number }
export type Fumarola = { x: number; z: number; estado: 'quieta' | 'aviso' | 'erupcion' | 'apagada'; t: number }
export type Acido = { x: number; z: number; r: number; r0: number; fase: number }
export type Roca = { id: number; x: number; z: number; r: number }
// Lo que el mar es en esta generación: cambia de una a otra.
export type Ambiente = { fum: [number, number][]; frioZ: number; luz: number; ola: number; plaga?: number; virus?: boolean }
// Un rasgo que pasó de una especie a otra (tragada sin digerir, o por intercambio al rozarse).
export type Prestamo = { lin: number; de: number; gen: keyof Genes; como: 'tragada' | 'roce' }

export const hab0 = (): Habitos => ({ barro: 0, oscuro: 0, absorbido: 0, movido: 0, luz: 0, contacto: 0, engullido: 0, cerca: 0, murio: 0, hambre: 0, divisiones: 0, sexo: 0, sol: 0, calor: 0, quemada: 0, frio: 0, acido: 0 })

let sig = 1
export const azar = (a: number, b: number) => a + Math.random() * (b - a)
const Z = B.mundo.zonas

export function nuevaPartida() {
  const T = B.mundo.tam / 2 - 3, rocas: Roca[] = []
  while (rocas.length < B.mundo.rocas) { const x = azar(-T, T), z = azar(Z.orilla + 3, T); if (Math.hypot(x, z + 8) > 6) rocas.push({ id: sig++, x, z, r: azar(0.8, 2.2) }) }
  const acidos: Acido[] = []
  while (acidos.length < B.mundo.acido.n) { const x = azar(-T, T), z = azar(Z.orilla + 4, T); if (Math.hypot(x, z + 8) > 10) { const r = azar(B.mundo.acido.radio[0], B.mundo.acido.radio[1]); acidos.push({ x, z, r, r0: r, fase: azar(0, 7) }) } }
  const lin = ([['tu linaje', 'tus células', 0xff8a2a, -8], ['celeste', 'celestes', 0x8fdcff, -15], ['roja', 'rojas', 0xff6a6a, 11]] as [string, string, number, number][])
    .map(([nombre, plural, color, casa], k): Linaje => { const n = k ? B.mundo.porLinaje : B.mundo.clones; return { nombre, plural, color, casa, genes: { ...B.genes }, n, extinta: false, nace: 1, padre: -1, muere: 0, pool: Array.from({ length: n }, () => ({ ...B.genes })) } })
  return {
    gen: 1, hace: 3900, cuerpo: null as Forma | null, pegadas: 0, receta: null as Receta | null, sigRec: null as Receta | null, cuerpoNuevo: false, oxNivel: 0, reto: 'Crece. Que tu linaje sea más que tú.', capitulo: 'El mar en calma', sigYo: null as Genes | null, oxigeno: 0, oxidado: false, acidos, inicial: { ...B.genes } as Genes, rocas, lin, caos: false, cuerpoDesde: 0,
    amb: { fum: B.mundo.fumarolas.map(f => [f[0], f[1]]), frioZ: B.mundo.frio.z, luz: 1, ola: 1 } as Ambiente,
    vistos: [] as string[], // frases del narrador que ya se dijeron (cada una una sola vez)
    historia: [] as { gen: number; texto: string[]; fin: string }[],
  }
}
export type Partida = ReturnType<typeof nuevaPartida>

// Lo que tus genes significan en el juego.
export function stats(g: Genes) {
  return {
    vel: (1.2 + 2.6 * g.flagelo - 0.5 * g.clorofila) * Math.pow(0.6 / g.tamano, 0.35) * (1 - 0.25 * Math.min(1, g.coraza)), // la pared dura pesa // las chicas son más rápidas
    emax: 100 * g.tamano,
    // cada rasgo cuesta energía mantenerlo: si no sirve, la selección lo va borrando
    gasto: 0.7 * (0.45 * g.tamano) + 0.25 * g.flagelo + 0.15 * (g.ocelo + g.quimio) + B.oxigeno.gasto * (g.pigmento + g.termo + g.abrigo + g.coraza + g.membrana + g.boca + g.respira + g.adhesion),
    vision: 5 + 12 * g.ocelo,
    quimio: 4 + 20 * g.quimio,
    luz: 1.6 * g.clorofila * (1 - 0.4 * Math.min(1, g.pigmento)), // el pigmento oscuro también tapa la luz que come el verde
    engulle: g.membrana >= 0.5, filtra: 1,
    ratio: g.boca >= 0.5 ? 1.0 : 1.5 - 0.3 * Math.min(1, (g.membrana - 0.5) * 2),
  }
}
// En la etapa del cuerpo, tu linaje ya no son células sueltas: cada "célula" del juego es un cuerpo entero.
// cada linaje puede ser de células sueltas o tener ya una forma de cuerpo (tú y, con el tiempo, tus rivales)
let cuerpos: boolean[] = [], planos: Pieza[][] = [], claves: string[] = []
type PartidaR = { cuerpo: Forma | null; receta: Receta | null; lin: { forma?: Forma; receta?: Receta; genes: Genes }[] }
export const fijarForma = (p: PartidaR) => {
  if (p.cuerpo && !p.receta) p.receta = recetaDe(p.lin[0].genes) // partidas guardadas antes de la receta
  for (const [k, L] of p.lin.entries()) if (k && L.forma && !L.receta) L.receta = recetaDe(L.genes)
  const rs = p.lin.map((L, k) => (k === 0 ? p.receta : L.receta) ?? null)
  cuerpos = p.lin.map((L, k) => !!(k === 0 ? p.cuerpo : L.forma)); planos = rs.map(r => (r ? plano(r) : [])); claves = rs.map(r => JSON.stringify(r))
}
export const planoLin = (k: number) => planos[k] ?? []
// cada cuerpo tiene SU receta (las hijas salen con errores al azar): así conviven variantes y la selección elige
const cachePlanos = new Map<string, Pieza[]>()
export const ponReceta = (c: Cel, r: Receta) => { c.rec = r; c.rk = JSON.stringify(r); if (!cachePlanos.has(c.rk)) { if (cachePlanos.size > 400) cachePlanos.clear(); cachePlanos.set(c.rk, plano(r)) } }
export const planoDe = (c: Cel) => (c.rk && (cachePlanos.get(c.rk) ?? (ponReceta(c, c.rec!), cachePlanos.get(c.rk)))) || planoLin(c.lin)
export const claveDe = (c: Cel) => c.rk ?? claveLin(c.lin)
export const simDe = (c: Cel) => c.rec?.sim ?? recetaSim(c.lin)
export const claveLin = (k: number) => claves[k] ?? ''
export const recetaSim = (k: number) => (claves[k] ? (JSON.parse(claves[k]) as Receta).sim : 'ninguna')
export const esCuerpo = (c: { lin: number }) => !!cuerpos[c.lin]
export const nDe = (c: Cel) => Math.max(1, Math.min(c.n ?? 1, planoDe(c).length))
// después de armar su forma, el cuerpo sigue creciendo: todas sus células se dividen juntas (cada ronda, el doble).
// 20 rondas seguidas dan un millón de células. Cuánto llega a crecer depende del gen del tamaño.
export const celulas = (c: Cel) => Math.max(1, c.n ?? 1)
export const rondas = (c: Cel) => Math.max(0, Math.log2(celulas(c) / Math.max(1, planoDe(c).length)))
export const maxCel = (c: Cel) => planoDe(c).length * 2 ** (10 + Math.round(c.g.tamano * 10))
export const completo = (c: Cel) => nDe(c) >= planoDe(c).length && rondas(c) >= 3 // adulto: ya puede tener hijas
export const recetaLinaje = (p: { receta: Receta | null; lin: { receta?: Receta }[] }, k: number) => (k === 0 ? p.receta : p.lin[k].receta) ?? null
export const tejido = (c: Cel): Record<string, number> => esCuerpo(c) ? cuenta(planoDe(c), nDe(c)) : {}
// piel dura o con espinas: cuesta mucho más tragarla
export const duro = (c: Cel) => { if (!esCuerpo(c)) return 0; const q = tejido(c); return ((q.pared ?? 0) + (q.espina ?? 0)) / nDe(c) }
export const U = 0.3 // tamaño de una célula dentro de un cuerpo o colonia
export function st(c: Cel) {
  const s = stBase(c); if (!c.acl) return s
  // mantener al cuerpo acostumbrado cuesta: cada cosa a la que estás acostumbrada del todo sube el gasto ~9% (comer poco, al revés, lo baja)
  let carga = 0; for (const k in c.acl) if (k !== 'hambre') carga += c.acl[k]
  return { ...s, vel: s.vel * (1 + 0.35 * acl(c, 'nado')), gasto: s.gasto * (1 + 0.2 * carga) * (1 - 0.5 * acl(c, 'hambre')), vision: s.vision + 10 * acl(c, 'oscuro'), quimio: s.quimio + 10 * acl(c, 'oscuro') }
}
function stBase(c: Cel) {
  const s = stats(c.g), k = c.pegadas ?? 0
  // colonia: hijas que no se soltaron. Más energía y más difícil de tragar, pero más lenta (salvo que remen todas)
  if (!esCuerpo(c) && k) return { ...s, vel: s.vel * (c.g.flagelo >= 0.3 ? 1 : Math.max(0.5, 1 - 0.06 * k)), emax: s.emax * (1 + 0.6 * k), gasto: s.gasto * (1 + 0.5 * k), luz: s.luz * (1 + 0.8 * k) }
  if (!esCuerpo(c)) return s
  // un cuerpo: lo que puede hacer sale de las células que ya le crecieron, y cada una cuesta mantenerla
  const n = nDe(c), q = cuenta(planoDe(c), n), t = (x: string) => q[x] ?? 0, f = 1 + 0.12 * rondas(c) // más células, más reserva y más gasto
  const vel = Math.max(0.5, Math.min(4, 0.7 + 0.6 * t('nadar') + 0.35 * t('aleta') + 0.12 * t('cilio') + 0.15 * t('pata') - 0.03 * n)) * (t('pared') > n / 2 ? 0.8 : 1)
  return { ...s, vel, emax: s.emax * n * 0.35 * f * (1 + 0.05 * t('reserva')), gasto: s.gasto * n * 0.3 * f, luz: s.luz * n * 0.15 + 0.5 * t('verde'), vision: s.vision + 2 + 4 * t('ojo'), quimio: s.quimio + 2 + 4 * t('antena'), engulle: t('boca') > 0 || t('pinza') > 0 || c.g.membrana >= 0.3, ratio: 1.2 - 0.1 * Math.min(2, t('pinza')), filtra: 1 + 0.1 * t('cilio') }
}
// un cuerpo recién nacido (de 1 o pocas células) mide lo mismo que una colonia de esas células: nunca menos
export const rad = (c: Cel) => esCuerpo(c) ? Math.max(U * ancho(planoDe(c), nDe(c)) * (1 + 0.02 * rondas(c)), radio(c.g, c.e) * (1 + 0.55 * Math.sqrt(nDe(c) - 1))) * (c.mengua ?? 1) : c.pegadas && planoLin(c.lin).length ? U * ancho(planoLin(c.lin), c.pegadas + 1) * (c.mengua ?? 1) : radio(c.g, c.e) * (1 + 0.55 * Math.sqrt(c.pegadas ?? 0)) * (c.mengua ?? 1)
// para chocar: un cuerpo alargado (gusano, cangrejo) no es un círculo lleno; choca con lo que de verdad ocupa (su área), no con el círculo que lo encierra
export const radChoque = (c: Cel) => esCuerpo(c) ? Math.min(rad(c), Math.max(radio(c.g, c.e), U * 1.25 * Math.sqrt(nDe(c)) * (1 + 0.02 * rondas(c)) * (c.mengua ?? 1))) : rad(c)
export const radio = (g: Genes, e: number) => 0.32 * Math.sqrt(g.tamano) * (0.75 + 0.5 * Math.max(0, Math.min(1, e / (100 * g.tamano))))
let amb: Ambiente = { fum: [], frioZ: B.mundo.frio.z, luz: 1, ola: 1 }
export const enLuz = (z: number) => z < Z.superficie
export const enFrio = (z: number) => z > amb.frioZ
export const enTierra = (z: number) => z < Z.orilla
// La ladera: al norte sube hasta la orilla, al sur baja a lo oscuro, al barro y al agua helada.
export const fondoY = (z: number) => -(z + 37) * 0.32
// Cuánta luz llega (1 en la orilla, 0 en lo hondo): cambia de a poco con la profundidad.
let dia = 1
export const luzEn = (z: number) => Math.max(0, Math.min(1, 1 + fondoY(z) / 12)) * amb.luz * dia
export type Zona = 'superficie' | 'media' | 'oscuro' | 'barro'
export const zona = (z: number): Zona => z < Z.superficie ? 'superficie' : z < Z.oscuro ? 'media' : z < Z.barro ? 'oscuro' : 'barro'
export const ZONA: Record<Zona, string> = {
  superficie: 'Orilla: luz y restos de la ola; el sol quema', media: 'Agua media: tranquila, poca comida',
  oscuro: 'Fondo oscuro: fumarolas, calor y explosiones', barro: 'Barro: escondida, pero lenta',
}

export const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z)
const hacia = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.atan2(b.x - a.x, b.z - a.z)
const T = B.mundo.tam / 2 - 1
const corriente = (z: number, t: number) => z < Z.oscuro ? Math.sin(t * 0.08 + z * 0.13) * B.mundo.corriente * (z < Z.superficie ? 1.5 * amb.ola : 0.6) : 0
const lento = (z: number) => z > Z.barro ? B.mundo.lentoBarro : 1
// con patas, el barro no frena: ahí es donde mejor se camina
const lentoDe = (c: Cel) => esCuerpo(c) && (tejido(c).pata ?? 0) >= 2 ? (c.z > Z.barro ? 1.3 : 1) : c.z > Z.barro ? lento(c.z) + (1 - lento(c.z)) * 2 * acl(c, 'barro') : 1
const mover = (s: { x: number; z: number; dir: number }, vel: number, dt: number) => {
  s.x = Math.max(-T, Math.min(T, s.x + Math.sin(s.dir) * vel * dt)); s.z = Math.max(Math.min(s.z, Z.orilla), Math.min(T, s.z + Math.cos(s.dir) * vel * dt))
}
const cel = (lin: number, x: number, z: number, e: number, g: Genes, yo = false): Cel => ({ id: sig++, lin, x, z, dir: azar(0, 7), e, cd: 0, yo, vivo: true, gesta: 0, g })
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.15
// Copiar los genes nunca es perfecto: cada hija nace un poco distinta, al azar. Bajo estrés se copia peor.
// A veces aparece algo nuevo (cualquier cosa, sirva o no).
export function mutar(g0: Genes, estres: boolean, nuevas = true, sesgo?: keyof Genes): { g: Genes; nuevo?: keyof Genes } {
  const g = { ...g0 }, M = B.mutacion, R = B.rangos as any
  for (const k of Object.keys(g) as (keyof Genes)[]) if (g[k] >= 0.05) { g[k] = Math.max(R[k][0], Math.min(R[k][1], g[k] + gauss() * (estres ? M.sigmaEstres : M.sigma))); if (k !== 'tamano' && g[k] < 0.05) g[k] = 0 }
  if (nuevas && Math.random() < (estres ? M.nuevaEstres : M.nueva)) {
    const faltan = (Object.keys(g) as (keyof Genes)[]).filter(k => g[k] < 0.05 && (k !== 'boca' || g.membrana >= 0.5))
    if (faltan.includes('adhesion')) faltan.push('adhesion', 'adhesion', 'adhesion')
    if (sesgo && faltan.includes(sesgo)) faltan.push(sesgo, sesgo, sesgo, sesgo) // nacer en un lugar duro: lo que lo aguanta tiene más chance de quedarse // no separarse bien es de los cambios más fáciles: la vida lo inventó más de 25 veces
    const k = faltan[Math.floor(Math.random() * faltan.length)]; if (k) { g[k] = M.valorNuevo; return { g, nuevo: k } }
  }
  return { g }
}
// Cómo se ve cada rasgo, dicho corto.
export const CUERPO: Record<keyof Genes, string> = { tamano: 'otro tamaño', flagelo: 'una cola', quimio: 'antenas para oler', clorofila: 'color verde que come luz', ocelo: 'un ojo rojo', membrana: 'una piel que se estira para tragar', boca: 'una boca', adhesion: 'piel pegajosa', pigmento: 'piel oscura contra el sol', termo: 'un brillo rojo que aguanta el calor', abrigo: 'escarcha que aguanta el frío', coraza: 'una pared dura', respira: 'puntos naranjos que usan oxígeno' }
// Al irse, a veces el virus deja en la célula un gen que robó de su anterior víctima.
function regalo(p: Partida, v: Vida, c: Cel) {
  if (!v.dona || v.dona.lin === c.lin || Math.random() > 0.4) return
  const dona = v.dona.g, opc = (Object.keys(dona) as (keyof Genes)[]).filter(k => k !== 'tamano' && dona[k] >= 0.15 && c.g[k] < 0.05 && (k !== 'boca' || c.g.membrana >= 0.5))
  const k = opc[Math.floor(Math.random() * opc.length)]; if (!k) return
  c.g[k] = 0.35; v.regalos.push({ lin: c.lin, gen: k, de: v.dona.lin })
  if (c.yo) { aviso(v, `El virus te dejó algo: ${CUERPO[k]}`); narrar(p, v, 'regalo') }
}
// ACOSTUMBRARSE: porfiar en algo (frío, calor, sol, hambre, nadar mucho, el barro, la oscuridad…) cambia al cuerpo
// durante su vida. No cambia los genes, pero las hijas heredan la mitad (como pasa de verdad con algunas marcas en el ADN),
// y así aguantan lo suficiente para que, si por azar aparece una mutación que sirve ahí, tenga tiempo de esparcirse.
export const ACL_CORTO: Record<string, string> = { frio: 'frío', calor: 'calor', acido: 'ácido', sol: 'sol', oxigeno: 'oxígeno', hambre: 'comer poco', nado: 'nadar', barro: 'barro', oscuro: 'oscuridad' }
const ACL: Record<string, string> = { frio: 'al frío', calor: 'al calor', acido: 'al ácido', sol: 'al sol', oxigeno: 'al oxígeno', hambre: 'a comer poco: gastas menos energía', nado: 'a nadar mucho: eres más rápida', barro: 'a moverte en el barro', oscuro: 'a la oscuridad: percibes más lejos' }
export const acl = (c: Cel, k: string) => c.acl?.[k] ?? 0
// se gana más rápido de lo que se pierde: subir al tope toma ~45 s porfiando; perderlo todo, ~2 minutos lejos de ahí
export const OLVIDO = 0.004
function aclimata(v: Vida, c: Cel, k: string, dt: number) {
  const a = (c.acl ??= {}), antes = a[k] ?? 0; a[k] = Math.min(0.45, antes + dt * (0.01 + OLVIDO))
  if (c.yo && antes < 0.2 && a[k] >= 0.2) aviso(v, `Tu cuerpo se está acostumbrando ${ACL[k]}. Tus hijas heredarán un poco de eso`)
  return 1 - a[k]
}
const ponCausa = (c: Cel, t: string, k: string) => { if (!c.causa) { c.causa = t; c.ck = k } }

export function nuevaVida(p: Partida) {
  amb = p.amb; fijarForma(p)
  const cels: Cel[] = [], emax = (k: number) => 100 * p.lin[k].genes.tamano
  const pool0 = p.lin[0].pool, yo = cel(0, 0, -8, emax(0) * B.vida.energiaInicial, { ...(p.sigYo ?? pool0[Math.floor(Math.random() * pool0.length)]) }, true); cels.push(yo); p.sigYo = null
  p.lin.forEach((L, k) => {
    if (L.extinta) return
    const cx = k ? azar(-25, 25) : 0
    const n = Math.min(cuerpos[k] ? 8 : 99, amb.plaga === k ? Math.min(30, L.n * 2) : L.n)
    // en la calma del principio todas las burbujas andan mezcladas y de tamaños distintos (para fundirse hay que encontrarse)
    const calma = !p.caos && !p.cuerpo, mezcla = calma // todas parten repartidas igual, también tus hermanas
    for (let i = 0; i < n; i++) cels.push(cel(k, mezcla ? azar(-22, 22) : cx + azar(-5, 5), mezcla ? azar(-18, 6) : L.casa + azar(-5, 5), emax(k) * (calma ? azar(0.15, 1) : azar(0.4, 0.7)), { ...L.pool[i % L.pool.length] }))
  })
  if (!p.cuerpo && p.pegadas) { yo.pegadas = p.pegadas; yo.e = st(yo).emax * B.vida.energiaInicial }
  let ir = 0; for (const c of cels) if (esCuerpo(c)) { const L = p.lin[c.lin], rs = L.recs?.length ? L.recs : null, r = c.yo && p.sigRec ? p.sigRec : rs ? rs[ir++ % rs.length] : recetaLinaje(p, c.lin); if (r) ponReceta(c, r); c.n = 1; c.yema = true; c.e = st(c).emax * 0.9 }
  p.sigRec = null // cada vida empieza como una sola célula: el cuerpo crece comiendo
  const nut: Nutriente[] = []
  for (let i = 0; i < 40; i++) nut.push({ x: azar(-T, T), z: azar(Z.orilla, Z.superficie + 4), vx: 0, vz: 0, t: azar(0, 20) })
  for (let i = 0; i < 140; i++) { const [fx, fz] = amb.fum[i % amb.fum.length], a = azar(0, 7), r = azar(0, 12); nut.push({ x: fx + Math.sin(a) * r, z: fz + Math.cos(a) * r, vx: 0, vz: 0, t: azar(0, 20) }) }
  return {
    fum: amb.fum.map(([x, z]) => ({ x, z, estado: 'quieta', t: azar(8, 30) }) as Fumarola), olaT: azar(B.mundo.ola.cada[0], B.mundo.ola.cada[1]), olaAviso: false,
    cels, yo, nut, restos: [] as Resto[], fin: '', edad: 0, reloj: 0, msg: '', msgT: 0, moviendo: false,
    cuerpos: 1, muertes: [] as string[], estres: p.lin.map(() => 0), bajas: p.lin.map(() => ({} as Record<string, number>)),
    todas: p.lin.map((_, k) => cels.filter(c => c.lin === k).map(c => c.g)), novedades: [] as { lin: number; gen: keyof Genes; id: number }[], prestamos: [] as Prestamo[], narra: '', narraT: 0,
    yoHab: hab0(), hab: p.lin.map(hab0),
    msgR: -99, chupaT: 0, llegaT: 0, meta: null as Meta | null, premio: false,
    blanco: null as Genes | null, dona: null as { g: Genes; lin: number } | null, regalos: [] as { lin: number; gen: keyof Genes; de: number }[], pulso: 0, dia: 1, virusT: amb.virus ? azar(15, 35) : -1,
    ruido: [] as string[], // sonidos que ocurrieron este cuadro (el audio los lee)
  }
}
export type Vida = ReturnType<typeof nuevaVida>
// mensajes cortos y pocos: el mismo no se repite antes de 20 segundos
const aviso = (v: Vida, t: string) => { if (t === v.msg && v.reloj - v.msgR < 20) return; v.msg = t; v.msgT = 2.5; v.msgR = v.reloj }

// El narrador: una frase corta la primera vez que pasa algo importante en la partida.
const FRASES: Record<string, string> = {
  inicio: 'Hace casi cuatro mil millones de años. En un mar sin nombre, células idénticas flotan sin saber qué son.',
  orilla: 'Por primera vez, una célula se atreve a subir hasta la luz.',
  oscuro: 'Abajo, donde no llega el sol, la vida come de la roca caliente.',
  frio: 'En el fondo helado hay comida que nadie ha tocado. Por algo será.',
  division: 'Una se vuelve dos. Así empieza todo linaje.',
  clon: 'Una célula muere, pero el linaje no. La vida sigue en sus hermanas.',
  fusion: 'Las burbujas crecieron y sus pieles ya se pegan al chocar: la más grande se va quedando con la otra, de a poco.',
  engulle: 'Por primera vez, una célula se traga a otra. El mar ya no es un lugar tranquilo.',
  erupcion: 'La roca escupe fuego. Las que estaban cerca no alcanzaron a entender.',
  tierra: 'La ola deja a una célula en la arena. Fuera del agua, la vida todavía no sabe existir.',
  colonia: 'Algunas hermanas ya no se separan. Juntas, aguantan más.',
  noche: 'Cae la noche. Sin sol, la orilla deja de quemar… y el verde deja de comer.',
  virus: 'Algo invisible pasa de célula en célula. Mata más a las que se parecen.',
  pareja: 'Por primera vez, dos células se juntan y mezclan lo que son. Sus hijas no se parecen del todo a ninguna.',
  regalo: 'El virus se fue, pero dejó algo escondido en tus genes. Algo que robó de otra especie.',
  cuerpo: 'Ya no eres una célula. Eres muchas, y ninguna puede vivir sin las otras.',
  casiCuerpo: 'Ocho células que ya no se sueltan. Algunas empiezan a hacer cosas distintas: es casi un cuerpo.',
  mutante: 'Una hija nace distinta. Nadie lo eligió: fue un error al copiarse.',
  oxigeno: 'El agua ya no es la misma. El oxígeno quema por dentro a quien no sabe usarlo. Solo el barro del fondo quedó libre de él.',
}
function narrar(p: Partida, v: Vida, k: string) {
  if (p.vistos.includes(k)) return
  p.vistos.push(k); v.narra = FRASES[k]; v.narraT = 6
}

// ¿Puede a envolver a b? Necesita membrana flexible y ser bastante más grande (con boca, basta con ser igual).
// Una célula pegada a dos hermanas de su colonia es más difícil de tragar.
// Grilla: el mar dividido en casillas, para que cada célula mire solo a las de al lado (así caben muchas más).
const CASILLA = 4
let grilla = new Map<number, Cel[]>(), grillaDe: Cel[] | null = null
const llave = (i: number, j: number) => (i + 500) * 1000 + (j + 500)
function armarGrilla(cels: Cel[]) {
  grilla = new Map(); grillaDe = cels
  for (const c of cels) { if (!c.vivo) continue; const k = llave(Math.floor(c.x / CASILLA), Math.floor(c.z / CASILLA)); const b = grilla.get(k); if (b) b.push(c); else grilla.set(k, [c]) }
}
function vecinas(c: { x: number; z: number }, radio: number, cels: Cel[]): Cel[] {
  if (grillaDe !== cels) return cels
  const out: Cel[] = [], n = Math.ceil(radio / CASILLA), i0 = Math.floor(c.x / CASILLA), j0 = Math.floor(c.z / CASILLA)
  for (let i = i0 - n; i <= i0 + n; i++) for (let j = j0 - n; j <= j0 + n; j++) { const b = grilla.get(llave(i, j)); if (b) for (const o of b) out.push(o) }
  return out
}
let grillaNut = new Map<number, Nutriente[]>()
function armarGrillaNut(nut: Nutriente[]) {
  grillaNut = new Map()
  for (const n of nut) { if (n.t >= 1e9) continue; const k = llave(Math.floor(n.x / CASILLA), Math.floor(n.z / CASILLA)); const b = grillaNut.get(k); if (b) b.push(n); else grillaNut.set(k, [n]) }
}
function nutCerca(c: { x: number; z: number }, radio: number): Nutriente[] {
  const out: Nutriente[] = [], n = Math.ceil(radio / CASILLA), i0 = Math.floor(c.x / CASILLA), j0 = Math.floor(c.z / CASILLA)
  for (let i = i0 - n; i <= i0 + n; i++) for (let j = j0 - n; j <= j0 + n; j++) { const b = grillaNut.get(llave(i, j)); if (b) for (const q of b) out.push(q) }
  return out
}
export function puedeEngullir(p: Partida, a: Cel, b: Cel, cels?: Cel[]) {
  const s = st(a); if (!s.engulle) return false
  const ra = rad(a), rb = rad(b) * s.ratio * (1 + 0.6 * duro(b)); if (ra < rb) return false
  if (ra >= rb * 1.6 || !cels || b.g.adhesion < 0.3) return true
  let n = 0; for (const o of vecinas(b, 1.3, cels)) if (o !== b && o.vivo && o.lin === b.lin && dist(o, b) < 1.3 && ++n >= 2) return false
  return true
}

// Al principio nadie tiene boca, pero las burbujas sí se fusionan: si chocas con una burbuja de otro linaje
// bastante más chica, la absorbes y creces; si es bastante más grande, te absorbe a ti. (Las primeras protocélulas crecían así.)
// La fusión no está desde el inicio: aparece a mitad del primer tramo, y después sigue siempre (también cuando ya hay cazadoras).
let fusionLista = false
export function puedeFundir(p: Partida, a: Cel, b: Cel) {
  // todas absorben con su membrana, sueltas, en colonia o en cuerpo (como las esponjas, que comen con las células de su borde):
  // basta con ser bastante más grande. Lo único que no se absorbe así es un cuerpo ya formado (8 células o más): para eso hace falta boca.
  // A un cuerpo ya formado (8 piezas o más) solo lo digiere otro cuerpo bastante más grande, por fuera y lento (sin boca: suelta jugos y absorbe, como los placozoos).
  if (esCuerpo(b) && nDe(b) >= 8) return fusionLista && a.lin !== b.lin && esCuerpo(a) && rad(a) >= rad(b) * 1.3 * (1 + 0.6 * duro(b))
  return fusionLista && a.lin !== b.lin && rad(a) >= rad(b) * 1.06 * (1 + 0.6 * duro(b))
}
function fusiones(p: Partida, v: Vida, dt: number) {
  // de a poco: mientras se tocan, la grande le va chupando a la chica; la chica se encoge hasta ser un punto y desaparece.
  // Si se separan a tiempo, la chica se salva (y de a poco recupera su tamaño). Pasa entre todas las especies, no solo contigo.
  const y = v.yo, cels = v.cels, tocadas = new Set<Cel>(); v.chupaT = Math.max(0, (v.chupaT ?? 0) - dt)
  for (const g of cels) {
    if (!g.vivo) continue
    for (const c of vecinas(g, rad(g) + 2, cels)) {
      if (c === g || !c.vivo || !g.vivo) continue
      // a una hermana solo la absorbes si tú quieres (Espacio o clic), y si eres más grande
      const hermana = g === y && c.lin === 0 && v.chupaT > 0 && !p.cuerpo && !y.pegadas && !c.pegadas && rad(y) >= rad(c) * 1.06
      if (!hermana && !puedeFundir(p, g, c)) continue
      const toque = radChoque(g) + radChoque(c) - dist(g, c); if (toque <= 0) continue // tocarse de verdad: con lo que el cuerpo ocupa, no con el círculo que lo encierra
      tocadas.add(c)
      const afuera = esCuerpo(c) && nDe(c) >= 8, e0 = Math.max(1, c.e), q = Math.min(c.e, dt * (20 + 80 * toque) * (c === y ? 0.5 : 1) * (afuera ? 0.35 : 1))
      c.e -= q; g.e = Math.min(st(g).emax, g.e + q * 0.9); if (g === y) v.yoHab.absorbido += q * 0.9 // cuenta para el reto de juntar energía
      c.mengua = (c.mengua ?? 1) * Math.sqrt(Math.max(0.01, c.e / e0))
      if (g === y) { v.pulso = 0.12; if (Math.random() < dt * 6) v.ruido.push('comer') }
      if (c.mengua > 0.12 && c.e > 0.5) continue
      if (esCuerpo(c) && celulas(c) > 1) { // a un cuerpo se lo come de a pedazos: pierde la mitad de sus células, o una pieza si ya es chico
        const P = planoDe(c).length; c.n = celulas(c) > P ? Math.max(P, Math.floor(celulas(c) / 2)) : nDe(c) - 1; c.mengua = 1; c.e = Math.max(c.e, 1)
        if (c === y) aviso(v, `Un cuerpo ${p.lin[g.lin].nombre} más grande te está digiriendo: perdiste parte de tu cuerpo`)
        if (g === y && afuera) aviso(v, 'Sin boca, tu cuerpo digiere por fuera: suelta jugos y se va quedando con el otro, de a pedazos')
        continue
      }
      if (c.pegadas) { // a una colonia no se la traga entera de una: pierde una célula, y la siguiente vuelve a resistir
        c.pegadas--; c.mengua = 1; c.e = Math.max(c.e, 1); v.bajas[c.lin].tragada = (v.bajas[c.lin].tragada ?? 0) + 1
        if (c === y) aviso(v, `Una burbuja ${p.lin[g.lin].nombre} más grande se tragó una célula de tu colonia`)
        continue
      }
      c.vivo = false; v.hab[c.lin].murio++; v.bajas[c.lin].tragada = (v.bajas[c.lin].tragada ?? 0) + 1
      if (g === y) { v.yoHab.engullido++; v.ruido.push('tragar'); if (c.lin !== 0) narrar(p, v, 'fusion') }
      else v.hab[g.lin].engullido++
      if (c === y) { ponCausa(y, `Una burbuja ${p.lin[g.lin].nombre} más grande te absorbió`, 'tragada'); v.ruido.push('tragar') }
    }
  }
  for (const c of cels) if (c.vivo && !tocadas.has(c) && c.mengua && c.mengua < 1) c.mengua = Math.min(1, c.mengua + dt * 0.04)
}
function engullir(p: Partida, v: Vida, a: Cel, b: Cel) {
  b.vivo = false; a.e = Math.min(st(a).emax, a.e + b.e * 0.7 + 10)
  const tb = tejido(b), dano = (tb.veneno ?? 0) * 8 + (tb.espina ?? 0) * 4; if (dano) { a.e -= dano; if (a.yo) aviso(v, 'Te hizo daño tragarla: tenía veneno o espinas') } // tragar algo venenoso o con espinas duele
  v.hab[b.lin].murio++; v.bajas[b.lin].tragada = (v.bajas[b.lin].tragada ?? 0) + 1
  if (a.yo) v.yoHab.engullido++; else v.hab[a.lin].engullido++
  if (b.yo) b.causa = `Te envolvió una célula ${p.lin[a.lin].nombre}`
  if (a.yo || b.yo || dist(a, v.yo) < 10) v.ruido.push('tragar')
  narrar(p, v, 'engulle')
  // a veces la tragada no se digiere: se queda adentro y le presta lo que sabía hacer (así nacieron las mitocondrias)
  if (a.lin !== b.lin && Math.random() < B.simbiosis.prob) {
    const gb = b.g, ga = a.g
    const util = (Object.keys(gb) as (keyof Genes)[]).filter(k => k !== 'tamano' && k !== 'membrana' && k !== 'boca' && gb[k] >= 0.3 && ga[k] < gb[k])
    if (util.length) v.prestamos.push({ lin: a.lin, de: b.lin, gen: util[Math.floor(Math.random() * util.length)], como: 'tragada' })
  }
}

// Dividirse toma tiempo (gestación). El lugar importa: en el frío tarda más, junto al calor menos,
// y las hijas que nacen bajo estrés (sol, ácido, hielo, fuego) mutan más.
export const lugarEstres = (p: Partida, v: Vida, c: { x: number; z: number }) =>
  p.acidos.some(a => dist(a, c) < a.r) ? 'acido' : enFrio(c.z) ? 'frio' : v.fum.some(f => f.estado !== 'apagada' && dist(f, c) < B.mundo.calor.radio + 1) ? 'calor'
  : zona(c.z) === 'superficie' && c.z < Z.superficie - 5 ? 'sol' : ''
const ritmoGesta = (p: Partida, v: Vida, c: Cel) => enFrio(c.z) ? 0.4 : v.fum.some(f => f.estado !== 'apagada' && dist(f, c) < 6) ? 1.6 : 1

function dividir(p: Partida, v: Vida, c: Cel) {
  if (c.gesta > 0) return false
  if (esCuerpo(c) && !completo(c)) return false // primero termina de crecer
  let n = 0; for (const o of v.cels) if (o.vivo && o.lin === c.lin) n++
  if (n >= (esCuerpo(c) ? 14 : B.mundo.maxPorLinaje)) return false
  c.gesta = B.vida.gestacion
  return true
}
function mezclar(p: Partida, v: Vida, c: Cel, o: Genes): Genes {
  const g = { ...c.g }, nuevos: (keyof Genes)[] = []
  for (const k of Object.keys(g) as (keyof Genes)[]) if (Math.random() < 0.5) { if (g[k] < 0.05 && o[k] >= 0.05) nuevos.push(k); g[k] = o[k] }
  if (c.yo && nuevos.length) aviso(v, `Tu hija heredó de tu pareja: ${nuevos.map(k => CUERPO[k]).join(', ')}`)
  return g
}
function partir(p: Partida, v: Vida, c: Cel) {
  if (c.e < st(c).emax * 0.3) { if (c.yo) aviso(v, 'La división falló: no te alcanzó la energía'); return }
  // con piel pegajosa, a veces tu hija no se suelta: se queda pegada a ti y la colonia crece
  if (c.yo && !esCuerpo(c) && c.g.adhesion >= 0.15 && Math.random() < Math.min(0.9, c.g.adhesion * 1.5)) {
    // la forma se decide con la primera hija pegada (según cómo se divide tu linaje) y la colonia crece de a una con esa forma
    if (!p.receta) { p.receta = recetaDe(c.g); fijarForma(p) }
    c.pegadas = (c.pegadas ?? 0) + 1; v.yoHab.divisiones++; v.ruido.push('dividir')
    if (c.pegadas >= 7) { // ya no son células pegadas: es un cuerpo, y sigue creciendo con la misma receta, sin cortes
      p.cuerpo = familia(p.receta); p.lin[0].forma = p.cuerpo; p.cuerpoDesde = p.gen; p.cuerpoNuevo = true; fijarForma(p)
      c.n = c.pegadas + 1; c.pegadas = 0; ponReceta(c, p.receta); for (const o of v.cels) if (o.lin === 0 && o !== c) { o.n = 1; o.yema = true }
      aviso(v, 'Tus células ya no se separan: ahora son un solo cuerpo'); narrar(p, v, 'casiCuerpo'); v.ruido.push('logro'); return
    }
    aviso(v, `Tu hija no se soltó: ahora son ${c.pegadas + 1} células pegadas`); narrar(p, v, 'colonia'); return
  }
  c.e *= 0.5
  // con pareja, la hija mezcla rasgo por rasgo lo de las dos madres
  const base = c.pareja ? mezclar(p, v, c, c.pareja) : c.g; c.pareja = undefined
  // en el primer capítulo todas son burbujas simples: lo nuevo (colas, sensores…) recién aparece después
  const lugar = lugarEstres(p, v, c), m = mutar(base, !!lugar, p.gen > 1), h = cel(c.lin, c.x + azar(-0.6, 0.6), c.z + azar(-0.6, 0.6), c.e, m.g)
  if (esCuerpo(c)) {
    h.n = 1; h.yema = true
    // la receta se copia con errores AL AZAR (no saben dónde vives): más errores si nace en un lugar duro.
    // Con pareja, la hija mezcla trozo por trozo la receta de las dos. Tú eliges con quién: eso sí es decisión.
    let r = c.rec ?? recetaLinaje(p, c.lin)
    if (c.parejaRec && r) r = mezclarRecetas(r, c.parejaRec)
    c.parejaRec = undefined
    if (r && Math.random() < (lugar ? 0.3 : 0.12)) { const m = mutarReceta(r, {}, 1); if (m.txt.length) { r = m.r; if (c.yo) { aviso(v, `¡Tu hija nació distinta: ${m.txt[0]}!`); narrar(p, v, 'mutante') } } }
    if (r) ponReceta(h, r)
    h.e = Math.min(h.e, st(h).emax) // la hija de un cuerpo empieza como una sola célula
  }
  if (c.acl) h.acl = Object.fromEntries(Object.entries(c.acl).map(([k, x]) => [k, x / 2])) // la hija hereda la mitad de lo acostumbrada
  v.cels.push(h); v.todas[c.lin].push(m.g)
  if (lugar) v.estres[c.lin]++
  if (m.nuevo) { v.novedades.push({ lin: c.lin, gen: m.nuevo, id: h.id }); if (c.yo) { aviso(v, `¡Tu hija nació distinta: con ${CUERPO[m.nuevo]}!`); narrar(p, v, 'mutante') } }
  if (c.yo) { v.yoHab.divisiones++; narrar(p, v, 'division'); v.ruido.push('dividir') } else v.hab[c.lin].divisiones++
}

// Nadie atraviesa nada: las células se empujan entre sí (la más gorda pesa más) y chocan con las rocas.
function choques(p: Partida, v: Vida, vivas: Cel[], dt: number) {
  const r = vivas.map(c => radChoque(c)), idx = new Map(vivas.map((c, i) => [c, i])), maxR = Math.max(0.5, ...r)
  for (let i = 0; i < vivas.length; i++) {
    const a = vivas[i]
    for (const b of vecinas(a, r[i] + maxR, vivas)) {
      const j = idx.get(b)!; if (j <= i) continue
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.001, m = r[i] + r[j]
      if (d >= m) continue
      if (a.lin === b.lin && (a.yo || b.yo) && !b.pegadas && !a.pegadas) continue // tus hermanas no te bloquean: te dejan pasar
      const wa = r[i] ** 3, wb = r[j] ** 3, k = (m - d) / d
      // a ti te empujan poco: el que se corre es el otro (si no, los cuerpos grandes te dejan atrapada)
      let ka = k * wb / (wa + wb), kb = k * wa / (wa + wb); if (a.yo) { ka *= 0.3; kb = k - ka } else if (b.yo) { kb *= 0.3; ka = k - kb }
      a.x -= dx * ka; a.z -= dz * ka; b.x += dx * kb; b.z += dz * kb
      if (a.lin === b.lin) {
        // colonia: hermanas pegadas comparten energía
        if (a.g.adhesion >= 0.3) { const q = (a.e - b.e) * 0.3 * dt; a.e -= q; b.e += q }
      } else if (Math.random() < B.simbiosis.roce * dt * 60) {
        // al rozarse, dos especies distintas a veces se pasan un pedacito de material
        const de = Math.random() < 0.5 ? a : b, a2 = de === a ? b : a, gd = de.g, ga = a2.g
        const util = (Object.keys(gd) as (keyof Genes)[]).filter(k => k !== 'tamano' && gd[k] >= 0.2 && ga[k] < gd[k])
        if (util.length) v.prestamos.push({ lin: a2.lin, de: de.lin, gen: util[Math.floor(Math.random() * util.length)], como: 'roce' })
      }
    }
    for (const o of p.rocas) {
      const dx = a.x - o.x, dz = a.z - o.z, d = Math.hypot(dx, dz) || 0.001, m = r[i] + o.r
      if (d < m) { a.x = o.x + dx / d * m; a.z = o.z + dz / d * m; if (!a.yo) a.dir += 1.2 }
    }
  }
}

// Cerebro simple de las otras células: huir, cazar si pueden, y si no buscar comida sin amontonarse.
function decidir(p: Partida, v: Vida, c: Cel, vivas: Cel[], dt: number) {
  const M = B.mundo, g = c.g, s = st(c), r = rad(c), yo = v.yo, L = p.lin[c.lin]
  const vis = (zona(c.z) === 'oscuro' || zona(c.z) === 'barro' ? 5 + s.quimio * 0.2 + 6 * g.ocelo : s.vision) + (amb.plaga === c.lin ? 4 : 0)
  let amenaza: Cel | null = null, presa: Cel | null = null, da = vis, dp = vis, cerca = 0
  for (const o of vecinas(c, vis, vivas)) {
    if (o === c || !o.vivo) continue
    const d = dist(o, c)
    if (d < 2) cerca++
    if (o.lin === c.lin || d >= vis || (zona(o.z) === 'barro' && d > 2)) continue
    if ((puedeEngullir(p, o, c, vivas) || puedeFundir(p, o, c)) && d < da) { da = d; amenaza = o }
    else if ((c.e < s.emax * (esCuerpo(c) ? 0.35 : 0.6) || amb.plaga === c.lin) && (puedeEngullir(p, c, o, vivas) || puedeFundir(p, c, o)) && d < dp) { dp = d; presa = o }
  }
  let vel = s.vel * 0.7 * lentoDe(c)
  const peligro = v.fum.find(f => (f.estado === 'aviso' || f.estado === 'erupcion') && dist(f, c) < M.erupcion.radio + 2 && g.termo < 0.8)
  const acido = g.coraza < 0.5 ? p.acidos.find(a => dist(a, c) < a.r + 0.5) : undefined
  if (peligro) { c.dir = hacia(peligro, c); vel = s.vel }
  else if (acido) c.dir = hacia(acido, c)
  else if (enFrio(c.z) && g.abrigo < 0.5 && (c.e < s.emax * 0.6 || Math.random() < dt * 0.3)) c.dir = Math.PI
  else if (enTierra(c.z)) c.dir = 0
  else if (zona(c.z) === 'superficie' && g.pigmento < 0.4 && c.e < s.emax * 0.5) c.dir = 0
  else if (amenaza) { c.dir = hacia(amenaza, c); vel = s.vel }
  else if (presa) { c.dir = hacia(c, presa); vel = s.vel; if (dp < r + rad(presa) + 0.2 && c.cd <= 0 && puedeEngullir(p, c, presa, vivas)) { c.cd = 1; engullir(p, v, c, presa) } }
  else {
    // la comida elegida se mantiene hasta comerla; si hay mucha gente alrededor, busca otra más lejos
    const sentidos = Math.max(vis, s.quimio)
    if (c.meta && (c.meta.t >= 1e9 || dist(c.meta, c) > sentidos * 1.5)) c.meta = undefined
    if (!c.meta || (cerca >= 4 && Math.random() < dt)) {
      const opciones = nutCerca(c, sentidos).map(n => [n, dist(n, c)] as const).filter(([n, d]) => d < sentidos && n.t < 1e9).sort((a, b) => a[1] - b[1]).slice(0, cerca >= 4 ? 12 : 4).map(x => x[0])
      c.meta = opciones[Math.floor(Math.random() * opciones.length)]
    }
    let junto: Cel | undefined; if (g.adhesion >= 0.3) for (const o of vecinas(c, 6, vivas)) { if (o !== c && o.lin === c.lin) { const d = dist(o, c); if (d < 6 && d > 1.4) { junto = o; break } } }
    if (c.lin === 0 && g.adhesion >= 0.3 && dist(c, yo) > 1.5) c.dir = hacia(c, yo)
    else if (junto && Math.random() < 0.5) c.dir = hacia(c, junto)
    else if (g.clorofila > 0.3 && luzEn(c.z) < 0.5 && c.e < s.emax * 0.7) c.dir = Math.PI
    else if (c.meta) c.dir = hacia(c, c.meta)
    else if (Math.abs(c.z - L.casa) > 12) c.dir = c.z > L.casa ? Math.PI : 0 // vuelve a su zona de siempre
    else { c.dir += azar(-2, 2) * dt; vel = s.vel * 0.4 }
  }
  mover(c, vel, dt); v.hab[c.lin].movido += vel * dt; if (vel >= s.vel * 0.9) aclimata(v, c, 'nado', dt)
  c.e -= s.gasto * dt * 0.8
  if (c.lin !== 0 && c.e >= s.emax * 0.85) dividir(p, v, c)
  // tus hermanas se reproducen solas igual que las otras especies (solo esperan a estar a salvo): el linaje no depende solo de ti
  else if (c.lin === 0 && c.e >= s.emax * 0.8 && !lugarEstres(p, v, c) && Math.random() < dt * 0.6) dividir(p, v, c)
}

// Desde el capítulo 3 las células ya pueden juntarse: si al dividirte tocas a una hermana, se mezclan.
// Una meta corta por capítulo, con avance. Cumplirla hace prosperar al linaje.
export type Meta = { tipo: 'linaje' | 'comer' | 'explorar' | 'cazar'; n: number; txt: string; prog: number; hecho: boolean; vistos: string[] }
function nuevaMeta(p: Partida, v: Vida): Meta {
  const ops: Meta['tipo'][] = ['linaje', 'comer', 'explorar']; if (st(v.yo).engulle) ops.push('cazar', 'cazar')
  const tipo = ops[Math.floor(Math.random() * ops.length)], mias = v.cels.filter(c => c.lin === 0).length
  const n = tipo === 'linaje' ? mias + 6 : tipo === 'comer' ? 400 : tipo === 'explorar' ? 3 : 4
  const txt = tipo === 'linaje' ? `Llega a ${n} células de tu linaje a la vez` : tipo === 'comer' ? `Junta ${n} de energía comiendo` : tipo === 'explorar' ? 'Visita la orilla, lo oscuro y el barro' : `Trágate a ${n} células`
  return { tipo, n, txt, prog: 0, hecho: false, vistos: [] }
}
function avanzarMeta(p: Partida, v: Vida) {
  const m = v.meta ??= nuevaMeta(p, v); if (m.hecho) return
  if (m.tipo === 'linaje') m.prog = Math.max(m.prog, v.cels.filter(c => c.lin === 0).length)
  else if (m.tipo === 'comer') m.prog = Math.round(v.yoHab.absorbido)
  else if (m.tipo === 'cazar') m.prog = v.yoHab.engullido
  else { const z = zona(v.yo.z) === 'media' ? '' : zona(v.yo.z); if (z && !m.vistos.includes(z)) m.vistos.push(z); m.prog = m.vistos.length }
  if (m.prog >= m.n) { m.hecho = true; v.premio = true; aviso(v, '¡Reto cumplido! Tu linaje prospera'); v.ruido.push('logro') }
}
export function parejaDe(p: Partida, v: Vida) {
  if (p.hace > 2000) return undefined // el sexo (mezclar genes de dos) aparece recién hace unos 2.000 millones de años
  const yo = v.yo, r = rad(yo)
  return v.cels.find(o => o.vivo && !o.yo && o.lin === 0 && o.gesta <= 0 && dist(o, yo) < r + rad(o) + 0.4)
}
export function actualizar(p: Partida, v: Vida, dt: number, ent: { x: number; z: number; sprint: boolean; comer: boolean; dividir: boolean }) {
  if (v.fin) return
  v.reloj += dt; v.edad += dt; v.pulso = Math.max(0, v.pulso - dt); v.msgT -= dt; v.narraT -= dt; v.ruido = []
  narrar(p, v, 'inicio'); if (cuerpos[0]) narrar(p, v, 'cuerpo')
  // día y noche: de noche la orilla no quema, pero tampoco hay luz para comer
  v.dia = Math.max(0.12, 0.55 + 0.55 * Math.sin(v.edad * Math.PI * 2 / 80)); dia = v.dia
  if (v.dia < 0.2) narrar(p, v, 'noche')
  const M = B.mundo, yo = v.yo
  if (p.oxidado) narrar(p, v, 'oxigeno')

  // las fumarolas del fondo sueltan nutrientes; los restos de células muertas también
  const E = M.erupcion
  for (const f of v.fum) {
    f.t -= dt
    if (f.estado === 'quieta' && Math.random() < dt * M.apagon.prob) { f.estado = 'apagada'; f.t = M.apagon.dura; if (dist(f, yo) < 14) aviso(v, 'La fumarola se apagó: aquí se acaba la comida') }
    if (f.t <= 0) {
      if (f.estado === 'quieta') { f.estado = 'aviso'; f.t = E.aviso; if (dist(f, yo) < 12) { aviso(v, '¡La fumarola tiembla!'); v.ruido.push('temblor') } }
      else if (f.estado === 'aviso') { f.estado = 'erupcion'; f.t = E.dura; if (dist(f, yo) < 16) { v.ruido.push('explosion'); narrar(p, v, 'erupcion') } }
      else { f.estado = 'quieta'; f.t = azar(E.cada[0], E.cada[1]) }
    }
    if (f.estado !== 'apagada' && v.nut.length < M.maxNutrientes && Math.random() < dt * M.nutrientesPorSeg * (f.estado === 'erupcion' ? 4 : 1)) {
      const a = azar(0, 7), s = azar(0.2, 0.7); v.nut.push({ x: f.x, z: f.z, vx: Math.sin(a) * s, vz: Math.cos(a) * s, t: 0 })
    }
  }
  if (v.nut.length < M.maxNutrientes && Math.random() < dt * M.olaPorSeg) v.nut.push({ x: azar(-T, T), z: azar(Z.orilla, Z.superficie + 4), vx: 0, vz: azar(0.1, 0.3), t: 0 })
  if (v.nut.length < M.maxNutrientes && Math.random() < dt * 1.5) v.nut.push({ x: azar(-T, T), z: azar(amb.frioZ + 1, T), vx: 0, vz: 0, t: 0 })
  // grumos: bocados grandes que flotan sueltos y hay que ir a buscar
  if (v.nut.length < M.maxNutrientes && Math.random() < dt * 0.5) v.nut.push({ x: azar(-T, T), z: azar(Z.orilla + 3, amb.frioZ), vx: azar(-0.2, 0.2), vz: azar(-0.2, 0.2), t: azar(0, 10), m: azar(2.5, 4) })
  v.olaT -= dt
  if (v.olaT <= M.ola.aviso && !v.olaAviso) { v.olaAviso = true; if (yo.z < Z.superficie) { aviso(v, '¡Viene una ola grande!'); v.ruido.push('ola') } }
  if (v.olaT <= 0) {
    const empuje = M.ola.fuerza * amb.ola * dt / M.ola.dura
    for (const c of v.cels) if (c.z < Z.superficie) { c.z -= empuje * (1 - (c.z - Z.orilla) / (Z.superficie - Z.orilla) * 0.7); if (c.z < Z.orilla - 4) c.z = Z.orilla - 4 }
    if (v.olaT <= -M.ola.dura) { v.olaT = azar(M.ola.cada[0], M.ola.cada[1]) / amb.ola; v.olaAviso = false }
  }
  for (const a of p.acidos) { a.x += Math.sin(v.reloj * 0.05 + a.fase) * 0.4 * dt; a.z += Math.cos(v.reloj * 0.04 + a.fase) * 0.3 * dt; a.r = a.r0 * (0.65 + 0.35 * Math.sin(v.reloj * 0.15 + a.fase)) }
  if (v.nut.length < M.maxNutrientes && Math.random() < dt * 1.2) { const a = p.acidos[Math.floor(Math.random() * p.acidos.length)], ang = azar(0, 7), rr = azar(0, a.r); v.nut.push({ x: a.x + Math.sin(ang) * rr, z: a.z + Math.cos(ang) * rr, vx: 0, vz: 0, t: 0 }) }
  for (const r of v.restos) { r.t += dt; if (r.t > 2.5) { r.t = 0; r.n--; v.nut.push({ x: r.x, z: r.z, vx: azar(-0.3, 0.3), vz: azar(-0.3, 0.3), t: 0 }) } }
  v.restos = v.restos.filter(r => r.n > 0)
  for (const n of v.nut) { n.x += corriente(n.z, v.reloj) * dt * 0.6; n.x += n.vx * dt; n.z += n.vz * dt; n.vx *= 1 - 0.3 * dt; n.vz *= 1 - 0.3 * dt; n.t += dt }
  v.nut = v.nut.filter(n => n.t < M.vidaNutriente)

  // tú
  v.moviendo = !!(ent.x || ent.z)
  const gy = yo.g, sy = st(yo), sprint = ent.sprint && v.moviendo && yo.e > 2
  // te deslizas: nadar empuja, el agua frena de a poco (y quedarte quieta y dejarte llevar no cuesta)
  const tope = sy.vel * (sprint ? 1.8 : 1) * lentoDe(yo)
  yo.vx ??= 0; yo.vz ??= 0
  if (v.moviendo) { const m = Math.hypot(ent.x, ent.z) || 1; yo.dir = Math.atan2(ent.x, ent.z); yo.vx += ent.x / m * tope * 2.4 * dt; yo.vz += ent.z / m * tope * 2.4 * dt }
  const fr = Math.max(0, 1 - 1.3 * dt); yo.vx *= fr; yo.vz *= fr
  const rap = Math.hypot(yo.vx, yo.vz); if (rap > tope && v.moviendo) { yo.vx *= tope / rap; yo.vz *= tope / rap }
  yo.x = Math.max(-T, Math.min(T, yo.x + yo.vx * dt)); yo.z = Math.max(Math.min(yo.z, Z.orilla), Math.min(T, yo.z + yo.vz * dt)); v.yoHab.movido += rap * dt; if (rap > tope * 0.8) aclimata(v, yo, 'nado', dt)
  yo.e -= sy.gasto * (sprint ? B.vida.multSprint : v.moviendo ? 1 : 0.5) * 0.8 * dt // mismo gasto que las demás
  if (ent.dividir) {
    if (yo.gesta > 0) { /* ya se nota: te estiras */ }
    else if (esCuerpo(yo) && !completo(yo)) aviso(v, 'Todavía eres muy joven: come y crece antes de tener hijas')
    else if (yo.e < sy.emax * 0.6) aviso(v, 'Te falta energía para dividirte')
    else {
      const par = parejaDe(p, v)
      if (par && dividir(p, v, yo)) { yo.pareja = { ...par.g }; yo.parejaRec = par.rec; par.e *= 0.8; v.yoHab.sexo++; aviso(v, 'Te juntas con una hermana: tu hija mezclará lo de las dos'); narrar(p, v, 'pareja') }
      else dividir(p, v, yo)
    }
  }
  if (ent.comer) v.chupaT = 0.4 // por si quieres absorber a una hermana más chica que estás tocando
  if (ent.comer && yo.cd <= 0) {
    yo.cd = 0.5
    const r = rad(yo), otra = v.cels.filter(o => o.vivo && !o.yo && dist(o, yo) < r + rad(o) + 0.35).sort((a, b) => dist(a, yo) - dist(b, yo))[0]
    if (!sy.engulle) { /* sin boca: absorber se ve (la otra se encoge), no hace falta decirlo */ }
    else if (!otra) { /* nada que tragar */ }
    else if (!puedeEngullir(p, yo, otra, v.cels)) aviso(v, 'Es muy grande para envolverla')
    else engullir(p, v, yo, otra)
  }

  // todas las células: gastan, absorben, usan la luz; las demás deciden solas
  const vivas = v.cels.filter(c => c.vivo); armarGrilla(vivas); armarGrillaNut(v.nut)
  for (const c of vivas) {
    if (!c.vivo) continue
    // lo acostumbrado se va perdiendo si ya no lo vives (lo que sí lo vive lo recupera en aclimata, más abajo)
    if (c.acl) for (const k in c.acl) { c.acl[k] -= dt * OLVIDO; if (c.acl[k] <= 0) delete c.acl[k] }
    const g = c.g, s = st(c), h = c.yo ? v.yoHab : v.hab[c.lin], r = rad(c)
    c.cd -= dt
    if (c.virus && c.virus > 0) { c.virus -= dt; c.e -= 1.8 * dt; if (c.virus <= 0) { c.virus = -1; regalo(p, v, c) } if (c.e <= 0) ponCausa(c, 'Un virus te mató', 'virus') }
    if (!c.yo) decidir(p, v, c, vivas, dt)
    // crecer: con energía de sobra, el cuerpo suma la célula que sigue en su receta
    c.crecT = (c.crecT ?? 0) - dt
    // crecer toma tiempo y comida: una célula nueva (o una ronda de divisiones) cada tanto, nunca de golpe
    // huevo con yema: el embrión arma todas sus piezas con la reserva que le dejó su madre (unos 10 s), sin salir a comer
    if (esCuerpo(c) && c.yema) {
      const P = planoDe(c).length
      if (c.yo && nDe(c) === 1 && (c.crecT ?? 0) <= 0) aviso(v, 'Naciste de un huevo: eres una célula que se está armando como su madre, con la yema que te dejó')
      if (nDe(c) >= P) c.yema = false
      else if ((c.crecT ?? 0) <= 0) { c.n = nDe(c) + 1; c.crecT = 10 / P; if (nDe(c) >= P) { c.yema = false; c.e = st(c).emax * 0.9; c.crecT = 4 } }
    }
    else if (esCuerpo(c) && celulas(c) < maxCel(c) && c.e >= s.emax * 0.7 && c.gesta <= 0 && c.crecT <= 0) { c.e -= s.emax * 0.35; c.crecT = nDe(c) < planoDe(c).length ? 1.5 : 4; c.n = nDe(c) < planoDe(c).length ? nDe(c) + 1 : celulas(c) * 2; if (c.yo) { const N = celulas(c); if (N >= 1000 && N < 2000) aviso(v, 'Tu cuerpo ya tiene más de mil células'); if (N >= 1e6 && N < 2e6) aviso(v, '¡Tu cuerpo ya tiene más de un millón de células!'); v.ruido.push('dividir'); v.pulso = 0.15 } }
    if (c.gesta > 0) { c.e -= 0.6 * dt; c.gesta -= dt * ritmoGesta(p, v, c); if (c.gesta <= 0) { c.gesta = 0; partir(p, v, c) } }
    const alcance = r * s.filtra + 0.35
    for (const n of nutCerca(c, alcance + 0.5)) if (n.t < 1e9 && dist(n, c) < alcance + 0.12 * ((n.m ?? 1) - 1)) {
      n.t = 1e9; const val = (n.m ?? 1) * M.nutriente * (enFrio(n.z) ? M.frio.rico : p.acidos.some(a => dist(a, n) < a.r) ? M.acido.rico : v.fum.some(f => f.estado !== 'apagada' && dist(f, n) < M.calor.radio) ? M.calor.rico : 1) * (p.oxidado ? 1 + g.respira : 1) // con oxígeno, quien sabe usarlo saca mucho más de la misma comida
      c.e += val; h.absorbido += val; if (c.yo) { v.ruido.push('comer'); v.pulso = 0.18 }
    }
    // un cuerpo que puede comer, se traga a las células sueltas que toca
    if (esCuerpo(c) && s.engulle && c.cd <= 0) { const presa = vivas.find(o => o.vivo && o.lin !== c.lin && dist(o, c) < r + rad(o) + 0.2 && puedeEngullir(p, c, o)); if (presa) { c.cd = 0.6; engullir(p, v, c, presa) } }
    const L = luzEn(c.z)
    c.e += s.luz * 1.5 * L * L * dt; h.luz += L * L * dt
    if (zona(c.z) === 'superficie') { const q = (Z.superficie - c.z) / (Z.superficie - Z.orilla) * amb.luz * dia; h.sol += q * dt; c.e -= M.uv * q * Math.max(0, 1 - g.pigmento) * aclimata(v, c, 'sol', dt) * dt; if (c.e <= 0) ponCausa(c, 'El sol te quemó', 'sol') }
    c.x += corriente(c.z, v.reloj) * dt
    for (const f of v.fum) {
      const d = dist(f, c)
      if (f.estado === 'erupcion' && d < E.radio) { c.e -= E.dano * Math.max(0, 1 - g.termo / 1.2) * aclimata(v, c, 'calor', dt) * dt; h.calor += dt * 3; if (c.e <= 0) { h.quemada++; ponCausa(c, 'Te quemó la explosión de una fumarola', 'calor') } }
      else if (f.estado !== 'apagada' && d < M.calor.radio) { const q = 1 - d / M.calor.radio; c.e -= M.calor.dano * q * Math.max(0, 1 - g.termo / 1.2) * aclimata(v, c, 'calor', dt) * dt; h.calor += q * dt * 0.6; if (c.e <= 0) { h.quemada++; ponCausa(c, 'Te acercaste demasiado al calor', 'calor') } }
    }
    if (enTierra(c.z)) { c.e -= M.ola.seca * dt; if (c.e <= 0) ponCausa(c, 'Una ola te dejó en la arena', 'tierra') }
    const zz = zona(c.z); if (zz === 'barro') { h.barro += dt; aclimata(v, c, 'barro', dt) } else if (zz === 'oscuro') { h.oscuro += dt; aclimata(v, c, 'oscuro', dt) }
    if (c.e < s.emax * 0.25) aclimata(v, c, 'hambre', dt)
    if (enFrio(c.z)) { h.frio += dt; c.e -= M.frio.dano * Math.max(0, 1 - g.abrigo) * aclimata(v, c, 'frio', dt) * dt; if (c.e <= 0) ponCausa(c, 'Te congelaste en el fondo', 'frio') }
    // después del gran cambio, el oxígeno envenena a quien no sabe usarlo (el barro queda libre de él)
    if (p.oxidado && c.z < Z.barro && g.respira < 0.5) { c.e -= B.oxigeno.dano * p.oxNivel * (1 - g.respira / 0.5) * aclimata(v, c, 'oxigeno', dt) * dt; if (c.e <= 0) ponCausa(c, 'El oxígeno te envenenó', 'oxigeno') }
    for (const a of p.acidos) if (dist(a, c) < a.r) { h.acido += dt; c.e -= M.acido.dano * Math.max(0, 1 - g.coraza) * aclimata(v, c, 'acido', dt) * dt; if (c.e <= 0) ponCausa(c, 'El ácido te deshizo', 'acido') }
    c.e = Math.min(s.emax, c.e)
    // en una colonia muere una célula, pero las otras siguen
    if (c.e <= 0 && c.pegadas) { c.pegadas--; c.e = st(c).emax * 0.3; if (c.yo) aviso(v, `${c.causa ?? 'Murió una célula de tu colonia'}: murió una de tu colonia, las otras siguen`); c.causa = c.ck = undefined }
    // con hambre, una se suelta y se va sola
    if (c.pegadas && c.e < st(c).emax * 0.12 && Math.random() < dt * 0.2) { c.pegadas--; v.cels.push(cel(0, c.x + 0.8, c.z, st(c).emax * 0.05 + 3, { ...c.g })); if (c.yo) aviso(v, 'Con hambre, una célula se soltó de tu colonia') }
    if (c.e <= 0) { c.vivo = false; h.hambre++; v.restos.push({ id: sig++, x: c.x, z: c.z, t: 0, n: 3 }); ponCausa(c, 'Te quedaste sin energía', 'hambre'); v.bajas[c.lin][c.ck!] = (v.bajas[c.lin][c.ck!] ?? 0) + 1 }
  }
  v.nut = v.nut.filter(n => n.t < 1e9)
  // OJO: se toman de v.cels (no de "vivas") para no perder a las que nacieron en este cuadro
  const vivas2 = v.cels.filter(c => c.vivo); armarGrilla(vivas2)
  choques(p, v, vivas2, dt)
  // el virus: entra en algunas células y se pasa por contacto. Ataca a un tipo de genes: cuanto más te pareces, más te contagia.
  if (v.virusT > 0 && (v.virusT -= dt) <= 0) {
    const L = Math.random() < 0.5 ? 0 : 1 + Math.floor(Math.random() * (p.lin.length - 1)), suyas = vivas2.filter(c => c.lin === L)
    v.blanco = suyas[0]?.g ?? null; for (const c of suyas.slice(0, 2)) c.virus = 10
    const otra = vivas2.filter(c => c.lin !== L); const d = otra[Math.floor(Math.random() * otra.length)]; v.dona = d ? { g: { ...d.g }, lin: d.lin } : null // el virus viene de otra especie, y trae pedazos de ella
    if (v.blanco) narrar(p, v, 'virus')
  }
  if (v.blanco) for (const a of vivas2) if (a.virus && a.virus > 0) for (const b of vivas2) {
    if (b.virus || b === a || dist(a, b) > 1.2) continue
    const dif = (Object.keys(b.g) as (keyof Genes)[]).reduce((s, k) => s + Math.abs(b.g[k] - v.blanco![k]), 0)
    if (Math.random() < dt * 0.8 * Math.exp(-dif / 0.15)) { b.virus = 10; if (b.yo) aviso(v, 'Te contagiaste del virus') }
  }
  v.cels = vivas2

  // si tu célula muere, sigues en la hermana más cercana; la generación termina cuando muere todo tu linaje
  if (!yo.vivo) {
    const causa = yo.causa ?? 'Moriste'
    v.muertes.push(causa); v.ruido.push('muerte')
    const hermanas = vivas2.filter(c => c.lin === 0), otra = hermanas[Math.floor(Math.random() * hermanas.length)] // cualquiera, al azar
    if (otra) { otra.yo = true; v.yo = otra; v.cuerpos++; aviso(v, `${causa}. Sigues en otra hermana, donde sea que esté.`); narrar(p, v, 'clon') }
    else { v.fin = v.cuerpos > 1 ? `${causa}. Era la última de tu linaje.` : causa; return }
  }
  const y = v.yo
  avanzarMeta(p, v)
  // el mar es enorme: si una especie queda con muy pocas aquí, de vez en cuando llega una desde otra parte (si ya no queda ninguna, se extinguió en este mar)
  v.llegaT = (v.llegaT ?? 0) - dt
  if (v.llegaT <= 0) { v.llegaT = 4; const cnt: number[] = p.lin.map(() => 0); for (const c of v.cels) if (c.vivo) cnt[c.lin]++
    p.lin.forEach((L, k) => { if (k === 0 || L.extinta || cnt[k] === 0 || cnt[k] >= 5) return
      const g = { ...L.pool[Math.floor(Math.random() * L.pool.length)] }, x = Math.random() < 0.5 ? -T + 1 : T - 1, h = cel(k, x, azar(-18, 6), 1, g)
      if (esCuerpo(h)) { const r = recetaLinaje(p, k); if (r) ponReceta(h, r); h.n = 1; h.yema = true }
      h.e = st(h).emax * 0.7; v.cels.push(h) }) }
  const lista = p.gen > 1 || v.reloj > 100
  if (lista && !fusionLista && p.gen === 1) { aviso(v, '¡Algo nuevo! Las burbujas empiezan a fundirse'); narrar(p, v, 'fusion'); v.ruido.push('logro') }
  fusionLista = lista; fusiones(p, v, dt)
  // lo que el narrador cuenta la primera vez que pasa
  if (enTierra(y.z)) { aviso(v, '¡En la arena! Vuelve al agua (hacia el sur)'); narrar(p, v, 'tierra') }
  else if (y.z < Z.superficie - 6) narrar(p, v, 'orilla')
  else if (zona(y.z) === 'oscuro') narrar(p, v, 'oscuro')
  if (enFrio(y.z)) narrar(p, v, 'frio')
  if (false) {
    if (zona(y.z) === 'superficie' && gy.pigmento < 0.5 && y.z < Z.superficie - 4) aviso(v, 'El sol te quema')
    else if (enFrio(y.z) && gy.abrigo < 0.5) aviso(v, 'Agua helada: te congelas')
    else if (v.fum.some(f => f.estado !== 'apagada' && dist(f, y) < M.calor.radio) && gy.termo < 0.5) aviso(v, 'Calor de la fumarola: te quemas')
    else if (p.acidos.some(a => dist(a, y) < a.r) && gy.coraza < 0.5) aviso(v, 'Ácido: te deshace la membrana')
    else if (p.oxidado && y.z < Z.barro && gy.respira < 0.3) aviso(v, 'El oxígeno te quema por dentro')
  }
  // hábitos tuyos que dependen de los demás
  const ry = rad(y)
  for (const o of vivas2) if (!o.yo) {
    const d = dist(o, y)
    if (d < ry + rad(o) + 0.15 && y.e < st(y).emax * 0.5) v.yoHab.contacto += dt
    if (o.lin === 0 && d < 2.5) v.yoHab.cerca += dt
  }
  if (y.g.adhesion >= 0.3 && vivas2.filter(o => o.lin === 0 && dist(o, y) < 1.5).length >= 3) narrar(p, v, 'colonia')
  for (const c of vivas2) if (!c.yo && c.e < st(c).emax * 0.5 && vivas2.some(o => o !== c && o.lin !== c.lin && dist(o, c) < 0.9)) v.hab[c.lin].contacto += dt
  if (v.edad >= B.vida.segundos) v.fin = 'Se acabó el tiempo de esta generación'
}
