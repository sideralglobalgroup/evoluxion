// Dibujo 3D simple de la sopa primitiva. Solo lee el estado; nunca cambia las reglas.
import * as THREE from 'three'
import B from '../datos/balance.json'
import { forma3d, nCel, tipos, type Forma } from '../sim/cuerpo'
import { puedeEngullir, puedeFundir, rad, st, esCuerpo, formaDeLin, radio, fondoY, parejaDe, type Partida, type Vida, type Cel } from '../sim/mundo'

const AGUA = 0x0d4a6e, VERDE = new THREE.Color(0x3cbf4a), OSCURO = new THREE.Color(0x3a2410), VIRUS = new THREE.Color(0xb040ff)
const lam = (c: number, o: object = {}) => new THREE.MeshLambertMaterial({ color: c, ...o })

export class Vista {
  r = new THREE.WebGLRenderer({ antialias: true })
  esc = new THREE.Scene()
  cam = new THREE.PerspectiveCamera(50, 1, 0.3, 300)
  fijo = new THREE.Group()
  mallas = new Map<number, THREE.Group>()
  restos = new Map<number, THREE.Mesh>()
  // capas que muestran habilidades invisibles: pared dura, escarcha (frío), brillo rojizo (calor)
  capas = {
    coraza: lam(0x9a9080, { transparent: true, opacity: 0.45, flatShading: true }),
    escarcha: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, wireframe: true }),
    brillo: new THREE.MeshBasicMaterial({ color: 0xff4010, transparent: true, opacity: 0.3, side: THREE.BackSide, fog: false }),
  }
  geo = {
    esfera: new THREE.SphereGeometry(1, 20, 14), nucleo: new THREE.SphereGeometry(0.35, 10, 8), ojo: new THREE.SphereGeometry(0.18, 8, 6),
    flag: new THREE.ConeGeometry(0.12, 1, 5).rotateX(-Math.PI / 2).translate(0, 0, -0.5), boca: new THREE.CircleGeometry(0.35, 12), nut: new THREE.SphereGeometry(0.1, 6, 4), capa: new THREE.SphereGeometry(1.12, 16, 10), escarcha: new THREE.IcosahedronGeometry(1.2, 0),
    antena: new THREE.SphereGeometry(0.09, 6, 4), mito: new THREE.SphereGeometry(0.11, 6, 4).scale(1.7, 1, 1),
  }
  m = {
    nucleo: lam(0x3a2a40), flag: lam(0xe8d8c0), ojo: new THREE.MeshBasicMaterial({ color: 0xff2020 }),
    boca: new THREE.MeshBasicMaterial({ color: 0x1a0a10, side: THREE.DoubleSide }), resto: lam(0x8a7a70), antena: new THREE.MeshBasicMaterial({ color: 0x70ffd0 }), mito: lam(0xff7a30),
  }
  nutLejos = new THREE.InstancedMesh(this.geo.nut, new THREE.MeshBasicMaterial({ color: 0xfff0a0 }), 700)
  nutSentidos = new THREE.InstancedMesh(this.geo.nut, new THREE.MeshBasicMaterial({ color: 0xffe060, fog: false }), 700)
  // aros de amenaza: rojo = te puede tragar, azul = la puedes tragar tú (cambia mientras creces)
  aroRojo = new THREE.InstancedMesh(new THREE.RingGeometry(1, 1.12, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff4040, fog: false, transparent: true, opacity: 0.75, depthTest: false }), 200)
  aroAzul = new THREE.InstancedMesh(new THREE.RingGeometry(1, 1.12, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x50b8ff, fog: false, transparent: true, opacity: 0.75, depthTest: false }), 200)
  anillo = new THREE.Mesh(new THREE.RingGeometry(1, 1.15, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, depthTest: false, transparent: true, opacity: 0.9 }))
  pareja = new THREE.Mesh(new THREE.RingGeometry(1, 1.12, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff7ad0, fog: false, depthTest: false, transparent: true, opacity: 0.9 }))
  zoom = 1
  ray = new THREE.Raycaster()
  mt = new THREE.Matrix4()
  brasas: THREE.Mesh[] = []
  acidos: THREE.Mesh[] = []
  chorros: THREE.Mesh[] = []
  hemi = new THREE.HemisphereLight(0xcfefff, 0x3a3020, 1.6)
  claro = new THREE.Color(0x6cc8ef)
  oscuro = new THREE.Color(0x02080e)

  constructor(el: HTMLElement) {
    el.appendChild(this.r.domElement)
    this.r.setPixelRatio(Math.min(devicePixelRatio, 2))
    this.esc.background = new THREE.Color(AGUA); this.esc.fog = new THREE.Fog(AGUA, 14, 30)
    this.esc.add(this.hemi)
    const sol = new THREE.DirectionalLight(0xffffff, 1.1); sol.position.set(10, 30, -20); this.esc.add(sol)
    this.anillo.renderOrder = 999
    this.pareja.renderOrder = 998
    this.esc.add(this.fijo, this.nutLejos, this.nutSentidos, this.anillo, this.pareja, this.aroRojo, this.aroAzul); this.aroRojo.renderOrder = this.aroAzul.renderOrder = 998; this.aroRojo.frustumCulled = this.aroAzul.frustumCulled = false
    new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight; this.r.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix() }).observe(el)
  }

  // Lo que no se mueve: la ladera (superficie al norte, oscuro y barro al sur), frío, ácido, fumarolas y rocas.
  escenario(p: Partida) {
    this.fijo.clear(); this.limpiar(); this.brasas = []; this.chorros = []
    const T = B.mundo.tam + 40, Z = B.mundo.zonas
    const pg = new THREE.PlaneGeometry(T, T, 1, 60).rotateX(-Math.PI / 2), pos = pg.attributes.position, col: number[] = []
    const arena = new THREE.Color(0xd8c48a), roca = new THREE.Color(0x4a4640), barro = new THREE.Color(0x3b2a1a), hielo = new THREE.Color(0xcfe8f5), c = new THREE.Color(), fz = p.amb.frioZ
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getZ(i); pos.setY(i, fondoY(z) - 0.6)
      c.copy(z < Z.oscuro ? arena : z < Z.barro ? roca : barro).lerp(z < Z.oscuro ? roca : barro, z < Z.oscuro ? Math.max(0, (z - Z.superficie) / (Z.oscuro - Z.superficie)) * 0.6 : 0); if (z > fz) c.lerp(hielo, Math.min(0.85, (z - fz) / 4)); col.push(c.r, c.g, c.b)
    }
    pg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); pg.computeVertexNormals()
    this.fijo.add(new THREE.Mesh(pg, new THREE.MeshLambertMaterial({ vertexColors: true })))
    const sup = new THREE.Mesh(new THREE.PlaneGeometry(T, T), new THREE.MeshBasicMaterial({ color: 0xbfefff, transparent: true, opacity: 0.25, side: THREE.DoubleSide, fog: false }))
    sup.rotation.x = -Math.PI / 2; sup.position.y = 0.05; this.fijo.add(sup)
    // agua helada en lo más profundo: una neblina blanca pegada al fondo
    const largo = T / 2 - fz, niebla = new THREE.Mesh(new THREE.PlaneGeometry(T, largo), new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.18, fog: false, depthWrite: false }))
    niebla.rotation.x = -Math.PI / 2 + Math.atan(0.32); niebla.position.set(0, fondoY(fz + largo / 2) + 1, fz + largo / 2); this.fijo.add(niebla)
    for (const [x, z] of p.amb.fum) { const h = new THREE.Mesh(new THREE.CircleGeometry(B.mundo.calor.radio, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff6020, transparent: true, opacity: 0.22, fog: false, depthTest: false })); h.position.set(x, fondoY(z) - 0.3, z); this.fijo.add(h) }
    this.acidos = p.acidos.map(() => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xb8ff6a, transparent: true, opacity: 0.1, fog: false, depthTest: false, depthWrite: false })); this.fijo.add(m); return m })
    for (const [x, z] of p.amb.fum) {
      const y = fondoY(z), f = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.4, 8), lam(0x3d3330)); f.position.set(x, y - 0.1, z)
      const brasa = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff9040, fog: false })); brasa.position.set(x, y + 0.6, z)
      const chorro = new THREE.Mesh(new THREE.SphereGeometry(B.mundo.erupcion.radio, 16, 10), new THREE.MeshBasicMaterial({ color: 0xff5a10, transparent: true, opacity: 0.35, fog: false })); chorro.position.set(x, y, z)
      this.brasas.push(brasa); this.chorros.push(chorro); this.fijo.add(f, brasa, chorro)
    }
    const rg = new THREE.DodecahedronGeometry(1), mr = lam(0x5a6670)
    for (const o of p.rocas) { const m = new THREE.Mesh(rg, mr); m.position.set(o.x, fondoY(o.z) - 0.2, o.z); m.scale.set(o.r, o.r * 0.7, o.r); m.rotation.y = o.id; this.fijo.add(m) }
  }

  // Dónde cae el mouse en el fondo, a la altura de tu célula.
  apuntar(nx: number, ny: number, y: number) {
    this.ray.setFromCamera(new THREE.Vector2(nx, ny), this.cam)
    const p = new THREE.Vector3(); return this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), p) ? p : null
  }

  // Un cuerpo de muchas células, armado con las reglas de su forma. Cada célula tiene su trabajo (y su color).
  cuerpo(c: Cel, f: Forma, color: number, n = nCel(c.g)) {
    const g = new THREE.Group(), P = forma3d(f, n), T = tipos(c.g, n)
    const orden = P.map((q, i) => i).sort((a, b) => f === 'filamento' ? a - b : Math.hypot(P[b][0], P[b][2]) - Math.hypot(P[a][0], P[a][2]))
    if (f === 'filamento') { orden.reverse() } // en el hilo, la cola va atrás y la cabeza adelante
    const col: Record<string, number> = { base: color, nadar: color, verde: 0x3cbf4a, pared: 0x8a8070, boca: 0x7a1a2a, ojo: color }
    orden.forEach((i, k) => {
      const tipo = f === 'filamento' && k >= n - 2 && T.includes('ojo') ? 'ojo' : T[k], [x, y, z] = P[i]
      const m = new THREE.Mesh(this.geo.esfera, this.mCuerpo(col[tipo] ?? color)); m.position.set(x, y, z); m.userData.base = [x, y, z]; m.name = 'pieza'; g.add(m)
      if (tipo === 'nadar') { const fl = new THREE.Mesh(this.geo.flag, this.m.flag); const out = Math.atan2(x, z || -1); fl.position.set(x, y, z); fl.rotation.y = f === 'filamento' ? 0 : out + Math.PI; fl.scale.set(1.3, 1.3, 1.6 + c.g.flagelo); fl.name = 'cola'; fl.userData.base = [x, y, z]; g.add(fl) }
      if (tipo === 'ojo') { const o = new THREE.Mesh(this.geo.ojo, this.m.ojo); o.position.set(x, y + 0.8, z + 0.3); o.scale.setScalar(1.6); g.add(o) }
    })
    g.userData.clave = `${f}:${n}:${T.join('')}`
    return g
  }
  mats = new Map<number, THREE.MeshLambertMaterial>()
  mCuerpo(c: number) { let m = this.mats.get(c); if (!m) { m = lam(c, { transparent: true, opacity: 0.9 }); this.mats.set(c, m) } return m }

  limpiar() { for (const o of [...this.mallas.values(), ...this.restos.values()]) this.esc.remove(o); this.mallas.clear(); this.restos.clear() }

  celda(c: Cel) {
    const g = new THREE.Group(), add = (n: string, geo: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(geo, m); o.name = n; g.add(o); return o }
    add('cuerpo', this.geo.esfera, lam(0xffffff, { transparent: true, opacity: 0.82 })) // piel propia: cada célula tiene su color
    for (const [ax, ay] of [[-0.35, 0.3], [0.35, 0.3], [0, 0.55], [-0.2, -0.05], [0.2, -0.05]]) add('antena', this.geo.antena, this.m.antena).position.set(ax, ay, 0.85) // sensores químicos: puntitos en la piel del frente, no colas
    for (const [x, y, z] of [[0.35, -0.1, 0.2], [-0.3, 0.05, 0.35], [0.05, -0.2, -0.45]]) { const m = add('mito', this.geo.mito, this.m.mito); m.position.set(x, y, z); m.rotation.y = x * 4 }
    add('nucleo', this.geo.nucleo, this.m.nucleo).position.set(0, 0.1, -0.1)
    add('flag', this.geo.flag, this.m.flag).position.set(0, 0, -0.9)
    add('ojo', this.geo.ojo, this.m.ojo).position.set(0, 0.55, 0.7)
    add('boca', this.geo.boca, this.m.boca).position.set(0, 0, 1.01)
    const k = this.capas
    add('coraza', this.geo.capa, k.coraza); add('escarcha', this.geo.escarcha, k.escarcha); add('brillo', this.geo.capa, k.brillo).scale.setScalar(1.15)
    return g
  }

  dibujar(p: Partida, v: Vida, primerPlano = false) {
    const t = v.reloj, yo = v.yo, sy = st(yo)
    this.capas.brillo.opacity = 0.3 * (0.7 + 0.3 * Math.sin(t * 3))
    const vivos = new Set<number>()
    for (const c of v.cels) {
      vivos.add(c.id)
      let o = this.mallas.get(c.id)
      if (esCuerpo(c) || c.pegadas) {
        // los cuerpos se rearman si cambian sus genes (al transformarse entre capítulos); una colonia, al crecer
        const col = !esCuerpo(c), f = (col ? (c.pegadas! < 7 ? 'lamina' : 'esfera') : formaDeLin(c.lin)) as Forma, n = col ? c.pegadas! + 1 : nCel(c.g), clave = `${f}:${n}:${tipos(c.g, n).join('')}`
        if (!o || o.userData.clave !== clave) { if (o) this.esc.remove(o); o = this.cuerpo(c, f, p.lin[c.lin].color, n); this.mallas.set(c.id, o); this.esc.add(o) }
        o.position.set(c.x, fondoY(c.z) + 0.15, c.z); o.rotation.y = c.dir; o.scale.setScalar((col ? radio(c.g, c.e) : 0.28) * (c.yo ? 1 + v.pulso : 1) * (c.gesta > 0 ? 1 + 0.25 * (1 - c.gesta / B.vida.gestacion) : 1))
        for (const m of o.children) { const b = m.userData.base as number[] | undefined; if (!b) continue
          if (f === 'filamento') m.position.x = b[0] + Math.sin(t * 4 - b[2] * 0.6 + c.id) * 0.6 // el hilo ondula
          else if (f === 'fronda') m.position.x = b[0] + Math.sin(t * 1.2 + b[1] * 0.4 + c.id) * 0.15 * b[1] // la fronda se mece
          else if (f === 'lamina') m.position.y = b[1] + Math.sin(t * 2 + b[0] + b[2]) * 0.15
        }
        if (f === 'esfera') o.rotation.y = c.dir + t * 0.6
        continue
      }
      if (o && o.userData.clave) { this.esc.remove(o); o = undefined }
      if (!o) { o = this.celda(c); this.mallas.set(c.id, o); this.esc.add(o) }
      const g = c.g, r = rad(c), q = (n: string) => o!.getObjectByName(n)!, todos = (n: string, f: (m: THREE.Object3D) => void) => o!.children.forEach(m => m.name === n && f(m))
      o.position.set(c.x, fondoY(c.z) + 0.2 + Math.sin(t * 1.5 + c.id) * 0.05, c.z); o.rotation.y = c.dir; o.scale.setScalar(r * (c.yo ? 1 + v.pulso : 1)); if (c.gesta > 0) { const k = 1 - c.gesta / B.vida.gestacion; o.scale.set(r * (1 + 0.6 * k), r * (1 - 0.15 * k), r * (1 - 0.1 * k)) }
      const piel = q('cuerpo') as THREE.Mesh; (piel.material as THREE.MeshLambertMaterial).color.setHex(p.lin[c.lin].color).lerp(VERDE, Math.min(1, g.clorofila * 1.6)).lerp(OSCURO, Math.min(0.75, g.pigmento * 1.2))
      if (c.virus && c.virus > 0) (piel.material as THREE.MeshLambertMaterial).color.lerp(VIRUS, 0.5 + 0.3 * Math.sin(t * 8))
      todos('antena', a => { a.visible = g.quimio >= 0.1; a.scale.setScalar(0.7 + g.quimio) }); todos('mito', m => { m.visible = g.respira >= 0.1; m.scale.setScalar(1 + g.respira) })
      const mb = Math.min(1, g.membrana); q('cuerpo').scale.set(1 + 0.14 * mb * Math.sin(t * 5 + c.id), 1, 1 + 0.14 * mb * Math.cos(t * 4 + c.id))
      const f = q('flag'); f.visible = g.flagelo >= 0.05; f.scale.set(1, 1, 0.6 + 1.6 * g.flagelo); f.rotation.y = Math.sin(t * 12 + c.id) * 0.4
      const e = q('ojo'); e.visible = g.ocelo >= 0.1; e.scale.setScalar(0.9 + g.ocelo)
      q('boca').visible = g.boca >= 0.5
      q('coraza').visible = g.coraza >= 0.1; q('coraza').scale.setScalar(0.97 + 0.1 * g.coraza); q('escarcha').visible = g.abrigo >= 0.1; q('escarcha').scale.setScalar(0.9 + 0.2 * g.abrigo); q('brillo').visible = g.termo >= 0.1; q('brillo').scale.setScalar(1.05 + 0.15 * g.termo)
      q('escarcha').rotation.y = t * 0.3
    }
    for (const [id, o] of this.mallas) if (!vivos.has(id)) { this.esc.remove(o); const pc = o.getObjectByName('cuerpo') as THREE.Mesh | undefined; if (pc) (pc.material as THREE.Material).dispose(); this.mallas.delete(id) }
    const rv = new Set<number>()
    for (const r of v.restos) {
      rv.add(r.id)
      if (!this.restos.has(r.id)) { const m = new THREE.Mesh(this.geo.esfera, this.m.resto); m.position.set(r.x, fondoY(r.z) - 0.4, r.z); this.restos.set(r.id, m); this.esc.add(m) }
      this.restos.get(r.id)!.scale.set(0.2 + r.n * 0.1, 0.12, 0.2 + r.n * 0.1)
    }
    for (const [id, o] of this.restos) if (!rv.has(id)) { this.esc.remove(o); this.restos.delete(id) }
    // nutrientes: los que sientes con tus sensores químicos brillan aunque estén lejos
    let a = 0, b = 0
    for (const n of v.nut) {
      const k = Math.cbrt(n.m ?? 1) * (n.m ? 1 + 0.08 * Math.sin(t * 3 + n.x) : 1); this.mt.makeScale(k, k, k).setPosition(n.x, fondoY(n.z) + 0.1 * k + Math.sin(t + n.x) * 0.1, n.z)
      if (yo.g.quimio >= 0.1 && Math.hypot(n.x - yo.x, n.z - yo.z) < sy.quimio) { if (b < 700) this.nutSentidos.setMatrixAt(b++, this.mt) }
      else if (a < 700) this.nutLejos.setMatrixAt(a++, this.mt)
    }
    this.nutLejos.count = a; this.nutSentidos.count = b
    let ra = 0, az = 0
    for (const c of v.cels) { if (c.yo || c.lin === 0 || !c.vivo || Math.hypot(c.x - yo.x, c.z - yo.z) > 14) continue
      const roja = puedeEngullir(p, c, yo) || puedeFundir(p, c, yo), azul = !roja && (puedeEngullir(p, yo, c) || puedeFundir(p, yo, c)); if (!roja && !azul) continue
      const s = rad(c) * (esCuerpo(c) ? 1.2 : 1.5) + 0.25; this.mt.makeScale(s, 1, s).setPosition(c.x, fondoY(c.z) + 0.2, c.z)
      if (roja && ra < 200) this.aroRojo.setMatrixAt(ra++, this.mt); else if (azul && az < 200) this.aroAzul.setMatrixAt(az++, this.mt) }
    this.aroRojo.count = ra; this.aroAzul.count = az; this.aroRojo.instanceMatrix.needsUpdate = this.aroAzul.instanceMatrix.needsUpdate = true
    this.nutLejos.instanceMatrix.needsUpdate = this.nutSentidos.instanceMatrix.needsUpdate = true
    const ry = rad(yo); this.anillo.position.set(yo.x, fondoY(yo.z) - 0.3, yo.z); this.anillo.scale.setScalar(esCuerpo(yo) ? ry * 1.15 : ry * 1.8 + 0.4)
    // una hermana que estás tocando: si te divides ahora, se mezclan
    const par = parejaDe(p, v); this.pareja.visible = !!par
    if (par) { this.pareja.position.set(par.x, fondoY(par.z) - 0.3, par.z); this.pareja.scale.setScalar(rad(par) * 1.8 + 0.3) }
    v.fum.forEach((f, i) => {
      const b = this.brasas[i], ch = this.chorros[i]; if (!b) return
      const m = b.material as THREE.MeshBasicMaterial
      m.color.setHex(f.estado === 'apagada' ? 0x333333 : f.estado === 'aviso' ? (Math.sin(t * 20) > 0 ? 0xff2000 : 0xffe000) : 0xff9040)
      b.scale.setScalar(f.estado === 'aviso' ? 1.6 : 1); ch.visible = f.estado === 'erupcion'; ch.scale.setScalar(0.8 + 0.2 * Math.sin(t * 15))
    })
    p.acidos.forEach((a, i) => { const m = this.acidos[i]; if (!m) return; m.position.set(a.x, fondoY(a.z) - 0.4, a.z); m.scale.setScalar(a.r); (m.material as THREE.MeshBasicMaterial).opacity = 0.06 + 0.05 * Math.sin(t * 2 + a.fase) })
    // más hondo, más oscuro
    this.claro.setHex(p.oxidado ? 0x6cc8ef : 0x6cc4a4) // antes del oxígeno, el mar con hierro era verdoso
    const yy = fondoY(yo.z), hondo = Math.min(1, Math.max(0, -yy / 18 * (1 - 0.4 * Math.min(1, yo.g.ocelo)) + (1 - v.dia) * 0.45)) // de noche oscurece; el ojo ayuda a ver
    const fondoCol = this.claro.clone().lerp(this.oscuro, hondo); (this.esc.background as THREE.Color).copy(fondoCol); this.esc.fog!.color.copy(fondoCol)
    this.hemi.intensity = 1.8 - 1.3 * hondo
    const fog = this.esc.fog as THREE.Fog; fog.near = 17; fog.far = 24 + sy.vision * 1.2
    const lejos = primerPlano ? (p.cuerpo ? 0.7 : 0.35) : this.zoom * (p.cuerpo ? 1.5 : 1)
    this.cam.position.lerp(new THREE.Vector3(yo.x, yy + 9 * lejos + 1, yo.z + 6 * lejos + 1.5), primerPlano ? 0.08 : 0.15)
    this.cam.lookAt(yo.x, yy + 0.2, yo.z)
    this.r.render(this.esc, this.cam)
  }
}
