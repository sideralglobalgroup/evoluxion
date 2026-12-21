// El "motor": la sopa primitiva. Todas las células parten iguales: absorben nutrientes y se dividen.
// Nadie puede comerse a nadie hasta que una mutación lo permita. No sabe nada de cómo se dibuja.
import B from '../datos/balance.json'

export type Genes = { tamano: number; flagelo: number; quimio: number; clorofila: number; ocelo: number; membrana: number; boca: number; adhesion: number; pigmento: number; termo: number; abrigo: number; coraza: number }
export type Habitos = { absorbido: number; movido: number; luz: number; contacto: number; engullido: number; cerca: number; murio: number; hambre: number; divisiones: number; sol: number; calor: number; quemada: number; frio: number; acido: number }
export type Linaje = { nombre: string; color: number; genes: Genes; n: number; extinta: boolean }
export type Cel = { id: number; lin: number; x: number; z: number; dir: number; e: number; cd: number; yo: boolean; vivo: boolean }
export type Nutriente = { x: number; z: number; vx: number; vz: number; t: number }
export type Resto = { id: number; x: number; z: number; t: number; n: number }
export type Fumarola = { x: number; z: number; estado: 'quieta' | 'aviso' | 'erupcion' | 'apagada'; t: number }
export type Acido = { x: number; z: number; r: number }
export type Roca = { id: number; x: number; z: number; r: number }

export const hab0 = (): Habitos => ({ absorbido: 0, movido: 0, luz: 0, contacto: 0, engullido: 0, cerca: 0, murio: 0, hambre: 0, divisiones: 0, sol: 0, calor: 0, quemada: 0, frio: 0, acido: 0 })

let sig = 1
const azar = (a: number, b: number) => a + Math.random() * (b - a)

export function nuevaPartida() {
  const T = B.mundo.tam / 2 - 3, rocas: Roca[] = []
  while (rocas.length < B.mundo.rocas) { const x = azar(-T, T), z = azar(-T, T); if (Math.hypot(x, z) > 6) rocas.push({ id: sig++, x, z, r: azar(0.8, 2.2) }) }
  const acidos: Acido[] = []
  while (acidos.length < B.mundo.acido.n) { const x = azar(-T, T), z = azar(-T, T); if (Math.hypot(x, z + 8) > 10) acidos.push({ x, z, r: azar(B.mundo.acido.radio[0], B.mundo.acido.radio[1]) }) }
  return {
    gen: 1, acidos, inicial: { ...B.genes } as Genes, rocas,
    lin: ([['tu linaje', 0xff8a2a], ['celeste', 0x8fdcff], ['roja', 0xff6a6a]] as [string, number][])
      .map(([nombre, color], k) => ({ nombre, color, genes: { ...B.genes }, n: k ? B.mundo.porLinaje : B.mundo.clones, extinta: false })) as Linaje[],
    historia: [] as { gen: number; causas: string[]; eco: string[]; fin: string }[],
  }
}
export type Partida = ReturnType<typeof nuevaPartida>

// Lo que tus genes significan en el juego.
export function stats(g: Genes) {
  return {
    vel: (1.2 + 2.6 * g.flagelo - 0.5 * g.clorofila) * Math.pow(0.6 / g.tamano, 0.35), // las chicas son más rápidas
    emax: 100 * g.tamano,
    gasto: 0.45 * g.tamano + 0.25 * g.flagelo + 0.15 * (g.ocelo + g.quimio),
    vision: 5 + 12 * g.ocelo,
    quimio: 4 + 20 * g.quimio,
    luz: 1.6 * g.clorofila,
    engulle: g.membrana >= 0.5,
    ratio: g.boca >= 0.5 ? 1.0 : 1.5 - 0.3 * Math.min(1, (g.membrana - 0.5) * 2),
  }
}
export const radio = (g: Genes, e: number) => 0.32 * Math.sqrt(g.tamano) * (0.75 + 0.5 * Math.max(0, Math.min(1, e / (100 * g.tamano))))
const Z = B.mundo.zonas
export const enLuz = (z: number) => z < Z.superficie
// La ladera: al norte sube hasta la superficie, al sur baja a lo oscuro y al barro.
export const enFrio = (z: number) => z > B.mundo.frio.z
export const enTierra = (z: number) => z < B.mundo.zonas.orilla
export const fondoY = (z: number) => -(z + 37) * 0.32
// Cuánta luz llega (1 en la orilla, 0 en lo hondo): cambia de a poco con la profundidad.
export const luzEn = (z: number) => Math.max(0, Math.min(1, 1 + fondoY(z) / 12))
export type Zona = 'superficie' | 'media' | 'oscuro' | 'barro'
export const zona = (z: number): Zona => z < Z.superficie ? 'superficie' : z < Z.oscuro ? 'media' : z < Z.barro ? 'oscuro' : 'barro'
export const ZONA: Record<Zona, string> = {
  superficie: 'Orilla: mucha luz y restos que trae la ola, pero el sol quema y las olas arrastran', media: 'Agua media: tranquila, pero hay poca comida',
  oscuro: 'Fondo oscuro: fumarolas con minerales, mucha comida, pero calor y explosiones', barro: 'Barro: escondida de todos, pero lenta',
}

const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z)
const hacia = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.atan2(b.x - a.x, b.z - a.z)
const T = B.mundo.tam / 2 - 1
const corriente = (z: number, t: number) => z < Z.oscuro ? Math.sin(t * 0.08 + z * 0.13) * B.mundo.corriente * (z < Z.superficie ? 1.5 : 0.6) : 0
const lento = (z: number) => z > Z.barro ? B.mundo.lentoBarro : 1
const mover = (s: { x: number; z: number; dir: number }, vel: number, dt: number) => {
  s.x = Math.max(-T, Math.min(T, s.x + Math.sin(s.dir) * vel * dt)); s.z = Math.max(Math.min(s.z, Z.orilla), Math.min(T, s.z + Math.cos(s.dir) * vel * dt))
}
const cel = (lin: number, x: number, z: number, e: number, yo = false): Cel => ({ id: sig++, lin, x, z, dir: azar(0, 7), e, cd: 0, yo, vivo: true })

export function nuevaVida(p: Partida) {
  const cels: Cel[] = [], emax = (k: number) => 100 * p.lin[k].genes.tamano
  const yo = cel(0, 0, -8, emax(0) * B.vida.energiaInicial, true); cels.push(yo)
  p.lin.forEach((L, k) => {
    if (L.extinta) return
    const cx = k ? azar(-25, 25) : 0, cz = k === 1 ? azar(-20, -10) : k === 2 ? azar(6, 16) : -8
    for (let i = 0; i < L.n; i++) cels.push(cel(k, cx + azar(-5, 5), cz + azar(-5, 5), emax(k) * azar(0.4, 0.7)))
  })
  const nut: Nutriente[] = []
  for (let i = 0; i < 40; i++) nut.push({ x: azar(-T, T), z: azar(Z.orilla, Z.superficie + 4), vx: 0, vz: 0, t: azar(0, 20) })
  for (let i = 0; i < 140; i++) { const [fx, fz] = B.mundo.fumarolas[i % B.mundo.fumarolas.length], a = azar(0, 7), r = azar(0, 12); nut.push({ x: fx + Math.sin(a) * r, z: fz + Math.cos(a) * r, vx: 0, vz: 0, t: azar(0, 20) }) }
  return {
    fum: B.mundo.fumarolas.map(([x, z]) => ({ x, z, estado: 'quieta', t: azar(8, 30) }) as Fumarola), olaT: azar(B.mundo.ola.cada[0], B.mundo.ola.cada[1]), olaAviso: false, cels, yo, nut, restos: [] as Resto[], fin: '', asesino: '', edad: 0, reloj: 0, msg: '', msgT: 0, moviendo: false,
    yoHab: hab0(), hab: p.lin.map(hab0),
  }
}
export type Vida = ReturnType<typeof nuevaVida>
const aviso = (v: Vida, t: string) => { v.msg = t; v.msgT = 3 }

// ¿Puede a envolver a b? Necesita membrana flexible y ser bastante más grande (con boca, basta con ser igual).
export function puedeEngullir(p: Partida, a: Cel, b: Cel) {
  const ga = p.lin[a.lin].genes, s = stats(ga)
  return s.engulle && radio(ga, a.e) >= radio(p.lin[b.lin].genes, b.e) * s.ratio
}

function engullir(p: Partida, v: Vida, a: Cel, b: Cel) {
  b.vivo = false; a.e = Math.min(stats(p.lin[a.lin].genes).emax, a.e + b.e * 0.7 + 10)
  v.hab[b.lin].murio++
  if (a.yo) v.yoHab.engullido++; else v.hab[a.lin].engullido++
  if (b.yo) { v.asesino = `una célula ${p.lin[a.lin].nombre}`; v.fin = `Te envolvió ${v.asesino}` }
}

function dividir(v: Vida, c: Cel) {
  if (v.cels.filter(o => o.vivo && o.lin === c.lin).length >= B.mundo.maxPorLinaje) return false
  c.e *= 0.5
  v.cels.push(cel(c.lin, c.x + azar(-0.6, 0.6), c.z + azar(-0.6, 0.6), c.e))
  if (c.yo) v.yoHab.divisiones++; else v.hab[c.lin].divisiones++
  return true
}

// Nadie atraviesa nada: las células se empujan entre sí y chocan con las rocas.
function choques(p: Partida, v: Vida, vivas: Cel[]) {
  const r = vivas.map(c => radio(p.lin[c.lin].genes, c.e))
  for (let i = 0; i < vivas.length; i++) {
    const a = vivas[i]
    for (let j = i + 1; j < vivas.length; j++) {
      const b = vivas[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.001, m = r[i] + r[j]
      if (d < m) { const wa = r[i] ** 3, wb = r[j] ** 3, k = (m - d) / d, ka = k * wb / (wa + wb), kb = k * wa / (wa + wb); a.x -= dx * ka; a.z -= dz * ka; b.x += dx * kb; b.z += dz * kb } // la más gorda pesa más y empuja
    }
    for (const o of p.rocas) {
      const dx = a.x - o.x, dz = a.z - o.z, d = Math.hypot(dx, dz) || 0.001, m = r[i] + o.r
      if (d < m) { a.x = o.x + dx / d * m; a.z = o.z + dz / d * m; if (!a.yo) a.dir += 1.2 }
    }
  }
}

export function actualizar(p: Partida, v: Vida, dt: number, ent: { x: number; z: number; sprint: boolean; comer: boolean; dividir: boolean }) {
  if (v.fin) return
  v.reloj += dt; v.edad += dt; v.msgT -= dt
  const M = B.mundo, st = p.lin.map(L => stats(L.genes)), yo = v.yo

  // las fumarolas del fondo sueltan nutrientes; los restos de células muertas también
  const E = M.erupcion
  for (const f of v.fum) {
    f.t -= dt
    if (f.estado === 'quieta' && Math.random() < dt * M.apagon.prob) { f.estado = 'apagada'; f.t = M.apagon.dura; if (dist(f, yo) < 14) aviso(v, 'La fumarola se apagó: la comida se acaba aquí. Busca otra.') }
    if (f.t <= 0) {
      if (f.estado === 'quieta') { f.estado = 'aviso'; f.t = E.aviso; if (dist(f, yo) < 12) aviso(v, '¡La fumarola tiembla: va a explotar! Aléjate.') }
      else if (f.estado === 'aviso') { f.estado = 'erupcion'; f.t = E.dura }
      else { f.estado = 'quieta'; f.t = azar(E.cada[0], E.cada[1]) }
    }
    if (f.estado !== 'apagada' && v.nut.length < M.maxNutrientes && Math.random() < dt * M.nutrientesPorSeg * (f.estado === 'erupcion' ? 4 : 1)) {
      const a = azar(0, 7), s = azar(0.2, 0.7); v.nut.push({ x: f.x, z: f.z, vx: Math.sin(a) * s, vz: Math.cos(a) * s, t: 0 })
    }
  }
  if (v.nut.length < M.maxNutrientes && Math.random() < dt * M.olaPorSeg) v.nut.push({ x: azar(-T, T), z: azar(Z.orilla, Z.superficie + 4), vx: 0, vz: azar(0.1, 0.3), t: 0 })
  if (v.nut.length < M.maxNutrientes && Math.random() < dt * 1.5) v.nut.push({ x: azar(-T, T), z: azar(M.frio.z + 1, T), vx: 0, vz: 0, t: 0 })
  v.olaT -= dt
  if (v.olaT <= M.ola.aviso && !v.olaAviso) { v.olaAviso = true; if (yo.z < Z.superficie) aviso(v, '¡Viene una ola grande! Aléjate de la orilla.') }
  if (v.olaT <= 0) {
    const empuje = M.ola.fuerza * dt / M.ola.dura
    for (const c of v.cels) if (c.z < Z.superficie) { c.z -= empuje * (1 - (c.z - Z.orilla) / (Z.superficie - Z.orilla) * 0.7); if (c.z < Z.orilla - 4) c.z = Z.orilla - 4 }
    if (v.olaT <= -M.ola.dura) { v.olaT = azar(M.ola.cada[0], M.ola.cada[1]); v.olaAviso = false }
  }
  for (const r of v.restos) { r.t += dt; if (r.t > 2.5) { r.t = 0; r.n--; v.nut.push({ x: r.x, z: r.z, vx: azar(-0.3, 0.3), vz: azar(-0.3, 0.3), t: 0 }) } }
  v.restos = v.restos.filter(r => r.n > 0)
  for (const n of v.nut) { n.x += corriente(n.z, v.reloj) * dt * 0.6; n.x += n.vx * dt; n.z += n.vz * dt; n.vx *= 1 - 0.3 * dt; n.vz *= 1 - 0.3 * dt; n.t += dt }
  v.nut = v.nut.filter(n => n.t < M.vidaNutriente)

  // tú
  v.moviendo = !!(ent.x || ent.z)
  const gy = p.lin[0].genes, sy = st[0], sprint = ent.sprint && v.moviendo && yo.e > 2
  if (v.moviendo) { yo.dir = Math.atan2(ent.x, ent.z); const vel = sy.vel * (sprint ? 1.8 : 1) * lento(yo.z); mover(yo, vel, dt); v.yoHab.movido += vel * dt }
  yo.e -= sy.gasto * (sprint ? B.vida.multSprint : v.moviendo ? 1 : 0.5) * dt
  if (ent.dividir) {
    if (yo.e < sy.emax * 0.6) aviso(v, 'Necesitas más energía para dividirte')
    else if (dividir(v, yo)) aviso(v, '¡Te dividiste! Nació un clon con tus genes')
    else aviso(v, 'Hay demasiados de tu linaje para seguir dividiéndote')
  }
  if (ent.comer && yo.cd <= 0) {
    yo.cd = 0.5
    const r = radio(gy, yo.e), otra = v.cels.filter(o => o.vivo && !o.yo && dist(o, yo) < r + radio(p.lin[o.lin].genes, o.e) + 0.35).sort((a, b) => dist(a, yo) - dist(b, yo))[0]
    if (!sy.engulle) aviso(v, 'Aún no puedes comerte a otras células: no tienes cómo. Solo absorbes nutrientes.')
    else if (!otra) aviso(v, 'No estás tocando a ninguna célula')
    else if (!puedeEngullir(p, yo, otra)) aviso(v, gy.boca >= 0.5 ? 'Es más grande que tú' : 'Es muy grande para envolverla: tienes que ser bastante más grande')
    else { engullir(p, v, yo, otra); aviso(v, otra.lin === 0 ? 'Envolviste a uno de tu linaje' : `¡Envolviste a una célula ${p.lin[otra.lin].nombre}!`) }
  }

  // todas las células: gastan, absorben, usan la luz; las demás deciden solas
  const vivas = v.cels.filter(c => c.vivo)
  for (const c of vivas) {
    if (!c.vivo) continue
    const g = p.lin[c.lin].genes, s = st[c.lin], h = c.yo ? v.yoHab : v.hab[c.lin], r = radio(g, c.e)
    c.cd -= dt
    if (!c.yo) {
      const vis = zona(c.z) === 'oscuro' || zona(c.z) === 'barro' ? 5 + s.quimio * 0.2 : s.vision
      let amenaza: Cel | null = null, presa: Cel | null = null, da = vis, dp = vis
      for (const o of vivas) {
        if (o === c || !o.vivo || o.lin === c.lin) continue
        const d = dist(o, c)
        if (d >= vis || (zona(o.z) === 'barro' && d > 2)) continue
        if (puedeEngullir(p, o, c) && d < da) { da = d; amenaza = o }
        else if (c.e < s.emax * 0.6 && puedeEngullir(p, c, o) && d < dp) { dp = d; presa = o }
      }
      let vel = s.vel * 0.7 * lento(c.z)
      const peligro = v.fum.find(f => (f.estado === 'aviso' || f.estado === 'erupcion') && dist(f, c) < M.erupcion.radio + 2 && g.termo < 0.8)
      if (peligro) { c.dir = hacia(peligro, c); vel = s.vel }
      else if (p.acidos.some(a => dist(a, c) < a.r + 0.5) && g.coraza < 0.5) { const a = p.acidos.find(a => dist(a, c) < a.r + 0.5)!; c.dir = hacia(a, c) }
      else if (enFrio(c.z) && g.abrigo < 0.5 && (c.e < s.emax * 0.6 || Math.random() < dt * 0.3)) c.dir = Math.PI
      else if (enTierra(c.z)) c.dir = 0
      else if (zona(c.z) === 'superficie' && g.pigmento < 0.4 && c.e < s.emax * 0.5) c.dir = 0
      else if (amenaza) { c.dir = hacia(amenaza, c); vel = s.vel }
      else if (presa) { c.dir = hacia(c, presa); vel = s.vel; if (dp < r + radio(p.lin[presa.lin].genes, presa.e) + 0.2 && c.cd <= 0) { c.cd = 1; engullir(p, v, c, presa) } }
      else {
        let mejor: Nutriente | null = null, dn = Math.max(s.vision, s.quimio)
        for (const n of v.nut) { const d = dist(n, c); if (d < dn) { dn = d; mejor = n } }
        const junto = g.adhesion >= 0.3 ? vivas.filter(o => o !== c && o.lin === c.lin && dist(o, c) < 6).sort((a, b) => dist(a, c) - dist(b, c))[0] : undefined
        if (c.lin === 0 && g.adhesion >= 0.3 && dist(c, yo) > 1.5) c.dir = hacia(c, yo)
        else if (junto && dist(junto, c) > 1.4 && Math.random() < 0.5) c.dir = hacia(c, junto)
        else if (g.clorofila > 0.3 && !enLuz(c.z) && c.e < s.emax * 0.7) c.dir = Math.PI
        else if (mejor) c.dir = hacia(c, mejor)
        else { c.dir += azar(-2, 2) * dt; vel = s.vel * 0.4 }
      }
      mover(c, vel, dt); h.movido += vel * dt
      c.e -= s.gasto * dt * 0.8
      if (c.e >= s.emax * 0.85) dividir(v, c)
    }
    // absorber los nutrientes que toques y la luz si tienes clorofila
    for (const n of v.nut) if (n.t < 1e9 && dist(n, c) < r + 0.35) { n.t = 1e9; const val = M.nutriente * (enFrio(n.z) ? M.frio.rico : v.fum.some(f => f.estado !== 'apagada' && dist(f, n) < M.calor.radio) ? M.calor.rico : 1); c.e += val; h.absorbido += val }
    const zn = zona(c.z)
    const L = luzEn(c.z)
    c.e += s.luz * 1.5 * L * L * dt; h.luz += L * L * dt
    if (zn === 'superficie') { const q = (Z.superficie - c.z) / (Z.superficie - Z.orilla); h.sol += q * dt; c.e -= M.uv * q * Math.max(0, 1 - g.pigmento) * dt }
    c.x += corriente(c.z, v.reloj) * dt
    for (const f of v.fum) {
      const d = dist(f, c)
      if (f.estado === 'erupcion' && d < M.erupcion.radio) { c.e -= M.erupcion.dano * Math.max(0, 1 - g.termo / 1.2) * dt; h.calor += dt * 3; if (c.e <= 0) { h.quemada++; if (c.yo) v.fin = 'Te quemó la explosión de una fumarola' } }
      else if (f.estado !== 'apagada' && d < M.calor.radio) { const q = 1 - d / M.calor.radio; c.e -= M.calor.dano * q * Math.max(0, 1 - g.termo / 1.2) * dt; h.calor += q * dt * 0.6; if (c.e <= 0) { h.quemada++; if (c.yo) v.fin = 'Te acercaste demasiado al calor de la fumarola' } }
    }
    if (enTierra(c.z)) { c.e -= M.ola.seca * dt; if (c.e <= 0 && c.yo) v.fin = 'Una ola te dejó en la arena y te secaste' }
    if (enFrio(c.z)) { h.frio += dt; c.e -= M.frio.dano * Math.max(0, 1 - g.abrigo) * dt }
    for (const a of p.acidos) if (dist(a, c) < a.r) { h.acido += dt; c.e -= M.acido.dano * Math.max(0, 1 - g.coraza) * dt }
    c.e = Math.min(s.emax, c.e)
    if (c.e <= 0) { c.vivo = false; h.hambre++; v.restos.push({ id: sig++, x: c.x, z: c.z, t: 0, n: 3 }); if (c.yo && !v.fin) v.fin = 'Te quedaste sin energía' }
  }
  v.nut = v.nut.filter(n => n.t < 1e9)
  const vivas2 = vivas.filter(c => c.vivo)
  choques(p, v, vivas2)
  // hábitos tuyos que dependen de los demás
  const ry = radio(gy, yo.e)
  if (enTierra(yo.z)) aviso(v, '¡Estás en la arena! Nada al agua (hacia el sur) o te secas')
  else if (v.msgT < -6) {
    if (zona(yo.z) === 'superficie' && gy.pigmento < 0.5) aviso(v, 'El sol te quema: aquí hay luz, pero pierdes energía')
    else if (enFrio(yo.z) && gy.abrigo < 0.5) aviso(v, 'Agua helada del fondo: aquí hay comida rica, pero te congelas. Come rápido y sube.')
    else if (v.fum.some(f => f.estado !== 'apagada' && dist(f, yo) < M.calor.radio) && gy.termo < 0.5) aviso(v, 'Calor de la fumarola: minerales ricos, pero te quemas. Come rápido y sal.')
    else if (p.acidos.some(a => dist(a, yo) < a.r) && gy.coraza < 0.5) aviso(v, 'Ácido: te está deshaciendo la membrana')
  }
  for (const o of vivas2) if (!o.yo) {
    const d = dist(o, yo)
    if (d < ry + radio(p.lin[o.lin].genes, o.e) + 0.15 && yo.e < sy.emax * 0.5) v.yoHab.contacto += dt
    if (o.lin === 0 && d < 2.5) v.yoHab.cerca += dt
  }
  for (const c of vivas2) if (!c.yo && c.e < st[c.lin].emax * 0.5 && vivas2.some(o => o !== c && o.lin !== c.lin && dist(o, c) < 0.9)) v.hab[c.lin].contacto += dt
  v.cels = vivas2
  if (!v.fin && v.edad >= B.vida.segundos) v.fin = 'Tu célula terminó su ciclo'
}
