import B from './datos/balance.json'
import { nuevaPartida, nuevaVida, actualizar, stats, zona, ZONA, enFrio, type Partida, type Vida, type Genes } from './sim/mundo'
import { saltar, especie, NOMBRE } from './sim/evolucion'
import { Vista } from './vista/vista3d'

const $ = (id: string) => document.getElementById(id)!
const hot = (window as any).claude?.hot
const esc = (s: string) => s.replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`)
let p: Partida, v: Vida, modo: 'jugar' | 'salto' | 'fin' = 'jugar', morph = 0, gAntes: Genes, gDespues: Genes
const teclas = new Set<string>(); let comer = false, dividir = false
addEventListener('keydown', e => { teclas.add(e.code); if (e.code === 'Space') { comer = true; e.preventDefault() } if (e.code === 'KeyE') dividir = true })
addEventListener('keyup', e => teclas.delete(e.code))
const vista = new Vista($('mar'))

// Controles táctiles: solo aparecen en celular o tablet. En el PC se juega con teclado.
const joy = { x: 0, z: 0 }
if (matchMedia('(pointer: coarse)').matches) {
  document.body.classList.add('tactil')
  const base = $('joy'), bola = $('bola')
  let id: number | null = null
  const mover = (e: PointerEvent) => {
    const r = base.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2
    let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m }
    joy.x = dx; joy.z = dy; bola.style.transform = `translate(${dx * R * 0.6}px,${dy * R * 0.6}px)`
  }
  base.addEventListener('pointerdown', e => { id = e.pointerId; base.setPointerCapture(id); mover(e) })
  base.addEventListener('pointermove', e => { if (e.pointerId === id) mover(e) })
  const soltar = (e: PointerEvent) => { if (e.pointerId !== id) return; id = null; joy.x = joy.z = 0; bola.style.transform = '' }
  base.addEventListener('pointerup', soltar); base.addEventListener('pointercancel', soltar)
  $('bDiv').addEventListener('pointerdown', e => { e.preventDefault(); dividir = true })
  $('bComer').addEventListener('pointerdown', e => { e.preventDefault(); comer = true })
}

function empezarVida() { v = nuevaVida(p); vista.limpiar(); modo = 'jugar'; $('panel').hidden = true }
function nuevaEspecie() { p = nuevaPartida(); vista.escenario(p); empezarVida() }

function hud() {
  const g = p.lin[0].genes, st = stats(g)
  const barra = (id: string, x: number) => ($(id) as HTMLElement).style.width = Math.max(0, Math.min(100, x)) + '%'
  barra('bEnergia', v.yo.e / st.emax * 100); barra('bVida', 100 - v.edad / B.vida.segundos * 100)
  $('gen').textContent = `Generación ${p.gen} de ${B.generaciones}`
  $('linaje').textContent = `Tu linaje: ${v.cels.filter(c => c.lin === 0).length} células · te dividiste ${v.yoHab.divisiones} ${v.yoHab.divisiones === 1 ? 'vez' : 'veces'}${v.yoHab.divisiones ? '' : ' (si no te divides, tus cambios no se heredan)'}`
  const caz = p.lin.filter(L => !L.extinta && stats(L.genes).engulle)
  $('rol').textContent = (caz.length ? `Pueden envolver a otras células: ${caz.map(L => L.nombre).join(', ')}.` : 'Todo es calma: ninguna célula puede comerse a otra todavía.')
    + p.lin.filter(L => L.extinta).map(L => ` La ${L.nombre} se extinguió.`).join('')
  $('zona').textContent = (v.yo.z < B.mundo.zonas.orilla ? '¡EN LA ARENA, TE SECAS!' : ZONA[zona(v.yo.z)]) + (enFrio(v.yo.z) ? ' · AGUA HELADA (comida rica)' : '') + (p.acidos.some(a => Math.hypot(a.x - v.yo.x, a.z - v.yo.z) < a.r) ? ' · ÁCIDO' : '')
  $('msg').textContent = v.msgT > 0 ? v.msg : ''
}

function mostrarSalto() {
  const fin = v.fin, r = saltar(p, v)
  gAntes = r.antes; gDespues = { ...p.lin[0].genes }; morph = 0
  const ultimo = p.gen > B.generaciones
  modo = ultimo ? 'fin' : 'salto'
  const li = (a: string[]) => a.map(x => `<p>${esc(x)}</p>`).join('')
  const g = p.lin[0].genes, i = p.inicial
  $('panel').innerHTML = `<h2>${esc(fin)}</h2>
    <h3>Tu linaje</h3>${li(r.causas)}<h3>En el resto del mar</h3>${li(r.eco)}
    ${ultimo ? `<h2>En qué se convirtió tu linaje</h2><p class="esp">${esc(especie(p))}</p>
      
      <button id="otra">Empezar otra vez desde la célula</button>` : `<button id="seguir">Seguir con un descendiente</button>`}`
  $('panel').hidden = false
  const b = document.getElementById('seguir'); if (b) b.onclick = empezarVida
  const o = document.getElementById('otra'); if (o) o.onclick = nuevaEspecie
}

function iniciar(d: any) {
  if (d?.p?.lin && d.p.rocas && d.p.acidos) { p = d.p; vista.escenario(p); empezarVida() } else nuevaEspecie()
  hot?.snapshot(() => ({ p }))
  let t0 = performance.now(), cuadro = 0
  const loop = (t: number) => {
    const dt = Math.min(0.05, (t - t0) / 1000); t0 = t
    if (modo === 'jugar') {
      const k = (c: string) => teclas.has(c) ? 1 : 0
      const jm = Math.hypot(joy.x, joy.z) > 0.25
      actualizar(p, v, dt, { x: k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft') + (jm ? joy.x : 0), z: k('KeyS') + k('ArrowDown') - k('KeyW') - k('ArrowUp') + (jm ? joy.z : 0), sprint: teclas.has('ShiftLeft') || teclas.has('ShiftRight') || Math.hypot(joy.x, joy.z) > 0.95, comer, dividir })
      comer = dividir = false
      if (v.fin) mostrarSalto()
      if (++cuadro % 6 === 0) hud()
      vista.dibujar(p, v)
    } else {
      // la célula se transforma frente a ti
      morph = Math.min(1, morph + dt / 2.5); v.reloj += dt
      const real = p.lin[0].genes
      p.lin[0].genes = Object.fromEntries(Object.keys(gDespues).map(k => [k, (gAntes as any)[k] + ((gDespues as any)[k] - (gAntes as any)[k]) * morph])) as Genes
      vista.dibujar(p, v, true)
      p.lin[0].genes = real
    }
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
hot?.ready ? hot.ready(iniciar) : iniciar(hot?.data ?? {})
