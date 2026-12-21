import B from './datos/balance.json'
import { nuevaPartida, nuevaVida, actualizar, stats, st, fijarForma, esCuerpo, celulas, ACL_CORTO, zona, ZONA, enFrio, fondoY, type Partida, type Vida, type Genes } from './sim/mundo'
import { saltar, especie, miles } from './sim/evolucion'
import { FORMAS } from './sim/cuerpo'
import { Vista } from './vista/vista3d'
import { encender, ambiente, sonar, musicaInicio } from './vista/sonido'

const $ = (id: string) => document.getElementById(id)!
const hot = (window as any).claude?.hot
const esc = (s: string) => s.replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`)
let p: Partida, v: Vida, modo: 'jugar' | 'salto' | 'fin' = 'jugar', morph = 0, gAntes: Genes, gDespues: Genes
const teclas = new Set<string>(); let comer = false, dividir = false
let pausa = false, yoAntes: unknown = null
const ayuda = () => $('ayuda').classList.toggle('oculta')
addEventListener('keydown', e => {
  if (e.code === 'KeyP' || e.code === 'Escape') { pausa = !pausa; const t = $('titulo'); t.innerHTML = pausa ? 'Pausa<small>P o Esc para seguir</small>' : ''; t.style.opacity = pausa ? '1' : '0' }
  if (e.code === 'KeyH') ayuda()
  encender(); teclas.add(e.code); if (e.code === 'Space') { comer = true; e.preventDefault() } if (e.code === 'KeyE') dividir = true })
addEventListener('keyup', e => teclas.delete(e.code))
addEventListener('pointerdown', () => encender())
const vista = new Vista($('mar'))

// Mouse: la célula nada hacia donde apuntas; clic izquierdo traga, clic derecho (mantenido) va rápido, la rueda acerca o aleja.
const raton = { nx: 0, ny: 0, activo: false, rapido: false }
const lienzo = $('mar')
lienzo.addEventListener('mousemove', e => { const r = lienzo.getBoundingClientRect(); raton.nx = (e.clientX - r.left) / r.width * 2 - 1; raton.ny = -((e.clientY - r.top) / r.height) * 2 + 1; raton.activo = true })
lienzo.addEventListener('mouseleave', () => raton.activo = false)
lienzo.addEventListener('mousedown', e => { encender(); if (e.button === 0) comer = true; if (e.button === 2) raton.rapido = true })
addEventListener('mouseup', e => { if (e.button === 2) raton.rapido = false })
lienzo.addEventListener('contextmenu', e => e.preventDefault())
lienzo.addEventListener('wheel', e => { e.preventDefault(); vista.zoom = Math.max(0.5, Math.min(2.2, vista.zoom * (e.deltaY > 0 ? 1.1 : 0.9))) }, { passive: false })
function haciaRaton(): [number, number] {
  if (!raton.activo || matchMedia('(pointer: coarse)').matches) return [0, 0]
  const w = vista.apuntar(raton.nx, raton.ny, fondoY(v.yo.z) + 0.2); if (!w) return [0, 0]
  const dx = w.x - v.yo.x, dz = w.z - v.yo.z, d = Math.hypot(dx, dz)
  return d < 0.7 ? [0, 0] : [dx / d, dz / d]
}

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

// Al empezar una especie nueva: el origen, en letras grandes, frase por frase. Clic o tecla para seguir.
function intro() {
  const d = $('intro'), frases = ['Hace 3.900 millones de años, en el fondo del mar…', 'el calor de la Tierra mezcló agua, roca y química durante millones de años.', 'Unas grasas se cerraron solas en una burbuja. Adentro quedaron moléculas que sabían copiarse.', 'Así naciste. Igual que miles de otras células. Ninguna mejor que otra.', 'Desde aquí, todo lo que vivas y todo lo que te pase irá formando lo que serás: tus habilidades y tus falencias.', 'Este es el comienzo de la vida.']
  d.innerHTML = frases.map((f, i) => `<p style="animation-delay:${i * 2.6}s">${f}</p>`).join('') + `<small style="animation-delay:${frases.length * 2.6}s">clic o una tecla para empezar</small>`
  d.hidden = false; pausa = true
  const cerrar = () => { d.hidden = true; pausa = false; removeEventListener('keydown', cerrar); d.onclick = null }
  setTimeout(() => { addEventListener('keydown', cerrar); d.onclick = cerrar }, 1500)
}
function empezarVida() {
  v = nuevaVida(p); yoAntes = null; vista.escenario(p); modo = 'jugar'; $('panel').hidden = true
  guardar()
  const t = $('titulo'); t.innerHTML = `${esc(p.capitulo)}<small>${esc(p.reto)} · Hace ${miles(Math.round(p.hace))} millones de años</small>`; t.style.opacity = '1'; setTimeout(() => t.style.opacity = '0', 4000)
}
// La partida se guarda al empezar cada capítulo: si cierras, sigues donde quedaste.
const CLAVE = 'evolucion-partida-v4' // subir el número cuando cambian las reglas del inicio: así no se carga una partida vieja
function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(p)) } catch { /* sin guardado */ } }
function cargado() { try { const t = localStorage.getItem(CLAVE); return t ? JSON.parse(t) : null } catch { return null } }
function nuevaEspecie() { p = nuevaPartida(); intro(); if (import.meta.env.DEV && location.hash) { if (location.hash === '#colonia') p.pegadas = 5; else if (location.hash === '#cangrejo') { p.cuerpo = 'artropodo'; p.receta = { sim: 'bilateral', seg: 4, ap: ['pinza', 'pata', 'pata', 'pata'], tam: [1.3, 1.3, 1.3, 1], piel: 'dura', frente: 'ojo', interior: 'normal' } } else p.cuerpo = location.hash.slice(1) as any; p.lin[0].pool.forEach(g => { g.flagelo = 0.5; g.clorofila = 0.4; g.ocelo = 0.3; g.coraza = 0.3 }) } empezarVida() } // (solo para probar: #fronda, #esfera…)

function hud() {
  const sy = st(v.yo)
  const barra = (id: string, x: number) => ($(id) as HTMLElement).style.width = Math.max(0, Math.min(100, x)) + '%'
  barra('bEnergia', v.yo.e / sy.emax * 100); barra('bVida', 100 - v.edad / B.vida.segundos * 100)
  $('gen').textContent = `Hace ${miles(Math.round(p.hace))} millones de años` // el reloj corre siempre: 1 segundo ≈ 1 millón de años
  const mias = v.cels.filter(c => c.lin === 0).length
  { // lo aprendido en vida (se borra) vs. lo que ya está en tus genes (permanente)
    const y = v.yo, ap = Object.entries(y.acl ?? {}).filter(([, x]) => x >= 0.02).sort((a, b) => b[1] - a[1]).map(([k, x]) => `${ACL_CORTO[k]} ${Math.round(x * 100 / 0.45)}%`)
    const NG: Partial<Record<keyof Genes, string>> = { abrigo: 'escarcha', termo: 'brillo térmico', coraza: 'pared dura', pigmento: 'pigmento', flagelo: 'cola', ocelo: 'ojo', quimio: 'antenas', membrana: 'membrana', boca: 'boca', clorofila: 'verde', respira: 'respira oxígeno', adhesion: 'piel pegajosa' }
    const gs = (Object.keys(NG) as (keyof Genes)[]).filter(k => y.g[k] >= 0.05).map(k => NG[k]!)
    if (y.rec) { const AP: Record<string, string> = { pata: 'patas', pinza: 'pinzas', aleta: 'aletas', cola: 'cola', cilio: 'pelitos' }; for (const a of new Set(y.rec.ap)) if (AP[a]) gs.push(AP[a]); if (y.rec.piel !== 'blanda') gs.push(y.rec.piel === 'dura' ? 'coraza' : 'espinas') }
    $('aprende').innerHTML = `<div><b>Aprendido en vida:</b> ${ap.join(' · ') || 'nada todavía'}</div><div class="gen"><b>En tus genes:</b> ${[...new Set(gs)].join(' · ') || 'nada nuevo'}</div>`
  }
  $('linaje').textContent = `Tu linaje: ${mias} ${p.cuerpo ? (mias === 1 ? 'cuerpo' : 'cuerpos') : mias === 1 ? 'célula' : 'células'}${v.yo.pegadas ? ` · ${v.yo.pegadas + 1} pegadas a ti` : ''}${esCuerpo(v.yo) ? ` · tu cuerpo: ${celulas(v.yo).toLocaleString('es')} células` : ''}`
  const m = v.meta
  $('reto').innerHTML = m ? `${m.hecho ? '✔ ' : ''}${m.txt} <span class="barra"><i style="width:${Math.min(100, 100 * m.prog / m.n)}%"></i></span> ${Math.min(m.prog, m.n)}/${m.n}` : p.reto
  const caz = p.lin.filter((L, k) => !L.extinta && v.cels.some(c => c.lin === k && st(c).engulle))
  $('rol').textContent = caz.length ? `Ya hay cazadoras: ${caz.map(L => L.plural).join(', ')}` : 'Nadie tiene boca: las burbujas solo se funden'
  $('zona').textContent = (v.yo.z < B.mundo.zonas.orilla ? '¡EN LA ARENA!' : ZONA[zona(v.yo.z)]) + (enFrio(v.yo.z) ? ' · AGUA HELADA' : '') + (p.acidos.some(a => Math.hypot(a.x - v.yo.x, a.z - v.yo.z) < a.r) ? ' · ÁCIDO' : '') + (v.yo.virus && v.yo.virus > 0 ? ' · VIRUS' : '') + (v.dia < 0.3 ? ' · NOCHE' : '') + (p.oxidado && v.yo.z < B.mundo.zonas.barro && v.yo.g.respira < 0.5 ? ' · OXÍGENO' : '')
  $('msg').textContent = v.yo.gesta > 0 ? `Dividiéndote… ${Math.round((1 - v.yo.gesta / B.vida.gestacion) * 100)}%` : v.msgT > 0 ? v.msg : ''
  const n = $('narra'); n.textContent = v.narraT > 0 ? v.narra : ''; n.style.opacity = v.narraT > 0 ? String(Math.min(1, v.narraT)) : '0'
}

// Árbol de la vida: cada especie es una línea en el tiempo; las nuevas salen de su madre.
function arbol() {
  const G = Math.max(2, p.gen), W = 420, fila = 24, H = p.lin.length * fila + 24, x = (g: number) => 20 + (g - 1) / (G - 1) * (W - 130)
  const y = (k: number) => 16 + k * fila, hex = (c: number) => '#' + c.toString(16).padStart(6, '0')
  const lineas = p.lin.map((L, k) => {
    const fin = L.extinta ? L.muere : G
    return `${L.padre >= 0 ? `<line x1="${x(L.nace)}" y1="${y(L.padre)}" x2="${x(L.nace)}" y2="${y(k)}" stroke="${hex(L.color)}" stroke-dasharray="3 2"/>` : ''}
      <line x1="${x(L.nace)}" y1="${y(k)}" x2="${x(fin)}" y2="${y(k)}" stroke="${hex(L.color)}" stroke-width="${k ? 4 : 6}"/>
      ${L.extinta ? `<text x="${x(fin) + 4}" y="${y(k) + 4}" font-size="12" fill="#a33">✕ ${esc(L.plural)}</text>` : `<text x="${x(fin) + 6}" y="${y(k) + 4}" font-size="12" fill="#123">${esc(k ? L.plural : 'tu linaje')}</text>`}`
  }).join('')
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">${lineas}<text x="20" y="${H - 2}" font-size="10" fill="#678">generación 1</text><text x="${x(G) - 40}" y="${H - 2}" font-size="10" fill="#678">ahora</text></svg>`
}

// Entre tramos no hay panel: la pantalla se nubla, pasan las generaciones, y vuelves al mismo mar ya cambiado.
function pasoTiempo(r: ReturnType<typeof saltar>, F: (typeof FORMAS)[keyof typeof FORMAS] | null) {
  const d = $('intro'), lineas = [
    r.multicelular && F ? `<p class="grande">Nace el primer cuerpo: ${esc(F.nombre)}</p><p>${esc(F.desc)}</p>` : `<p class="grande">Pasan las generaciones…</p>`,
    ...r.cuerpo.slice(0, 2).map(x => `<p>${esc(x)}</p>`), ...r.mar.slice(0, 1).map(x => `<p class="chico">${esc(x)}</p>`),
    r.dato ? `<p class="chico">Dato real: ${esc(r.dato)}</p>` : '']
  d.className = 'paso'; d.innerHTML = lineas.join('') + '<small>clic o una tecla para seguir</small>'; d.hidden = false
  let listo = false
  const seguir = () => { if (listo) return; listo = true; d.hidden = true; d.className = ''; removeEventListener('keydown', seguir); d.onclick = null; empezarVida() }
  setTimeout(() => { addEventListener('keydown', seguir); d.onclick = seguir }, 1500); setTimeout(seguir, 12000)
}
function mostrarSalto() {
  const fin = v.fin, r = saltar(p, v)
  fijarForma(p)
  gAntes = { ...v.yo.g }; gDespues = { ...p.sigYo! }; morph = 0
  // la historia termina al llegar al presente, o tras un buen trecho siendo cuerpo; el reloj no te obliga a cambiar
  const ultimo = r.extinto || p.hace <= 0 || (!!p.cuerpo && p.gen - (p.cuerpoDesde ?? 0) > B.etapasCuerpo)
  modo = ultimo ? 'fin' : 'salto'
  const li = (a: string[]) => a.map(x => `<p>${esc(x)}</p>`).join('')
  const total = 3900 - p.hace, F = p.cuerpo ? FORMAS[p.cuerpo] : null
  $('panel').innerHTML = `<h2>${esc(fin)}</h2>
    <p class="tiempo">Pasan ${r.paso} millones de años. Lo que viste se repitió en miles de generaciones. Ahora: hace ${miles(p.hace)} millones de años.</p>
    ${r.multicelular && F ? `<h2>Nace el primer cuerpo: ${F.nombre}</h2><div class="cuerpo"><p>${esc(F.desc)}</p><p>Nadie lo eligió: salió de lo que tu linaje ya era. Tu linaje tardó ${miles(total)} millones de años en llegar aquí; a la vida real le tomó unos 2.000 millones.</p></div>`
      : r.extinto ? '' : `<h3>${p.cuerpo ? 'Tu nuevo cuerpo' : 'Tu nueva célula'}</h3><div class="cuerpo">${li(r.cuerpo)}</div>`}
    ${li(r.causas)}${r.eco.length ? `<h3>El resto del mar</h3>${li(r.eco)}` : ''}${r.mar.length ? `<h3>El mar cambia</h3>${li(r.mar)}` : ''}${r.dato ? `<p class="dato">Dato real: ${esc(r.dato)}</p>` : ''}
    ${ultimo ? `<h2>${r.extinto ? 'Tu linaje se extinguió' : 'Fin de esta historia'}</h2>
      <p>${r.extinto ? 'No quedó ninguna de tus células. Les pasa a casi todas las especies: el mar sigue sin ti.' : `Pasaron ${miles(total)} millones de años desde la primera célula. Tu linaje llegó a ser esto:${p.cuerpo ? '' : ' nunca dejó de ser una célula, y le fue bien así: las bacterias siguen siendo la vida más abundante del planeta.'}`}</p>
      <p class="esp">${esc(especie(p))}</p><h3>El árbol de la vida</h3>${arbol()}
      <button id="otra">Empezar otra vez desde la célula</button>` : `<button id="seguir">${r.multicelular ? 'Seguir como cuerpo' : 'Seguir con una descendiente'}</button>`}`
  if (!ultimo) { pasoTiempo(r, F); return } // sin panel: una frase grande y el mar sigue
  $('panel').hidden = false
  const b = document.getElementById('seguir'); if (b) b.onclick = empezarVida
  const o = document.getElementById('otra'); if (o) o.onclick = nuevaEspecie
}

function iniciar(d: any) {
  if (import.meta.env.DEV) (window as any).__ev = () => ({ p, v }) // solo para probar
  const guardada = d?.p ?? cargado()
  if (guardada?.amb && guardada.lin?.[0]?.pool && guardada.hace && guardada.reto) {
    p = guardada; empezarVida()
    if (!d?.p && p.gen > 1) { // al abrir: ¿seguir donde quedaste o empezar de nuevo?
      const i = $('intro'); i.innerHTML = `<p>Tienes una partida guardada: hace ${miles(Math.round(p.hace))} millones de años.</p><div><button id="seguirG">Seguir donde quedé</button> <button id="nuevaG">Empezar de nuevo desde la célula</button></div>`
      i.hidden = false; pausa = true
      $('seguirG').onclick = () => { i.hidden = true; pausa = false }
      $('nuevaG').onclick = () => { i.hidden = true; pausa = false; nuevaEspecie() }
    }
  } else nuevaEspecie()
  setTimeout(() => $('ayuda').classList.add('oculta'), 30000) // la ayuda se esconde sola; H la vuelve a mostrar
  hot?.snapshot(() => ({ p }))
  let t0 = performance.now(), cuadro = 0
  const loop = (t: number) => {
    const dt = Math.min(0.05, (t - t0) / 1000); t0 = t
    if (pausa) vista.dibujar(p, v)
    else if (modo === 'jugar') {
      const k = (c: string) => teclas.has(c) ? 1 : 0
      const jm = Math.hypot(joy.x, joy.z) > 0.25
      let mx = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft') + (jm ? joy.x : 0), mz = k('KeyS') + k('ArrowDown') - k('KeyW') - k('ArrowUp') + (jm ? joy.z : 0)
      if (!mx && !mz) [mx, mz] = haciaRaton() // sin teclas, manda el mouse
      actualizar(p, v, dt, { x: mx, z: mz, sprint: teclas.has('ShiftLeft') || teclas.has('ShiftRight') || raton.rapido || Math.hypot(joy.x, joy.z) > 0.95, comer, dividir })
      comer = dividir = false
      p.hace = Math.max(0, p.hace - dt) // 1 segundo ≈ 1 millón de años
      for (const s of v.ruido) sonar(s)
      if (v.yo !== yoAntes) { // moriste y sigues en otra hermana: el tiempo sigue igual
        if (yoAntes && !v.fin) { const t = $('titulo'); t.innerHTML = `Moriste. Sigues en otra hermana<small>Tu linaje sigue vivo</small>`; t.style.opacity = '1'; setTimeout(() => t.style.opacity = '0', 3000) }
        yoAntes = v.yo
      }
      ambiente(Math.min(1, Math.max(0, -fondoY(v.yo.z) / 18))); musicaInicio()
      if (v.fin) mostrarSalto()
      if (++cuadro % 6 === 0) hud()
      vista.dibujar(p, v)
    } else {
      // la célula se transforma frente a ti
      morph = Math.min(1, morph + dt / 2.5); v.reloj += dt
      v.yo.g = Object.fromEntries(Object.keys(gDespues).map(k => [k, (gAntes as any)[k] + ((gDespues as any)[k] - (gAntes as any)[k]) * morph])) as Genes
      vista.dibujar(p, v, true)
    }
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
hot?.ready ? hot.ready(iniciar) : iniciar(hot?.data ?? {})
