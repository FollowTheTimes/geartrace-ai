import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Part } from './search'

type P = [number, number, number]
const metal = (color: string, m = 0.55, r = 0.36) =>
  new T.MeshStandardMaterial({ color, metalness: m, roughness: r })
export function makeMachine() {
  const steel = metal('#adbac2'),
    rail = metal('#e2e8e8', 0.76, 0.24),
    white = metal('#e7edea', 0.18),
    black = metal('#161f27', 0.34),
    tire = metal('#14191e', 0.05, 0.72),
    body = metal('#67747c'),
    graphite = metal('#333e45'),
    orange = metal('#ffa718', 0.25, 0.25),
    blue = metal('#388f94', 0.15),
    ivory = metal('#fcf2d7', 0.01, 0.6),
    glass = metal('#839998', 0.12, 0.25)
  const led = new T.MeshBasicMaterial({ color: '#58ecbc' }),
    red = metal('#d73420', 0.1),
    beam = new T.MeshBasicMaterial({ color: '#f76028', transparent: true, opacity: 0.7 })
  const groups = {
    all: new T.Group(),
    feed: new T.Group(),
    head: new T.Group(),
    sensor: new T.Group(),
    control: new T.Group(),
  }
  const half = Math.PI / 2
  let target = groups.all
  function shape(g: T.BufferGeometry, m: T.Material, p: P, r: P = [0, 0, 0]) {
    const o = new T.Mesh(g, m)
    o.position.set(...p)
    o.rotation.set(...r)
    target.add(o)
    return o
  }
  function box(p: P, s: P, m: T.Material, rad = 0, r?: P) {
    return shape(rad ? new RoundedBoxGeometry(...s, 1, rad) : new T.BoxGeometry(...s), m, p, r)
  }
  function cyl(p: P, rad: number, h: number, m: T.Material, axis = 'y', segments = 24) {
    shape(
      new T.CylinderGeometry(rad, rad, h, segments),
      m,
      p,
      axis === 'x' ? [0, 0, half] : axis === 'z' ? [half, 0, 0] : [0, 0, 0],
    )
  }
  const bolt = (x: number, y: number, z: number) => {
    cyl([x, y, z], 0.029, 0.019, black, 'z', 8)
    cyl([x, y, z + 0.012], 0.015, 0.01, rail, 'z', 6)
  }
  function line(points: P[], m: T.Material, rad = 0.028) {
    shape(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        32,
        rad,
        8,
        false,
      ),
      m,
      [0, 0, 0],
    )
  }
  function label(p: P, w: number, h: number, text: string, bg = '#18232a', ink = '#eee') {
    const el = document.createElement('canvas')
    el.width = 640
    el.height = 144
    const c = el.getContext('2d')!
    c.fillStyle = bg
    c.fillRect(0, 0, 640, 144)
    c.fillStyle = ink
    c.font = 'bold 84px Arial'
    c.textBaseline = 'middle'
    c.fillText(text, 35, 78, 570)
    const map = new T.CanvasTexture(el)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    shape(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }), p)
  }
  // Twin frame, levelling feet and sheet-metal electrical cabinet.
  for (const x of [-2.49, 2.29])
    for (const z of [-0.72, 0.81]) {
      cyl([x, 0.075, z], 0.135, 0.105, tire)
      cyl([x, 0.19, z], 0.056, 0.2, rail)
      cyl([x, 0.27, z], 0.09, 0.05, graphite, 'y', 6)
      box([x, 0.8, z], [0.18, 1.02, 0.18], steel, 0.016)
      for (const d of [-0.05, 0.05]) box([x + d, 0.81, z + 0.091], [0.012, 0.98, 0.008], graphite)
    }
  box([-0.1, 0.34, 0.04], [5.18, 0.15, 1.72], graphite, 0.035)
  box([-0.1, 0.88, 0], [4.85, 1.01, 1.49], body, 0.06)
  for (const x of [-1.65, -0.1, 1.45]) {
    box([x, 0.87, 0.768], [1.525, 0.94, 0.064], steel, 0.024)
    box([x + 0.54, 0.98, 0.823], [0.068, 0.28, 0.066], black, 0.018)
    cyl([x + 0.54, 1.054, 0.86], 0.018, 0.01, rail, 'z')
    for (const dx of [-0.69, 0.69]) for (const y of [0.48, 1.26]) bolt(x + dx, y, 0.803)
  }
  for (let i = 0; i < 8; i++) box([1.24, 0.57 + i * 0.053, 0.804], [0.65, 0.021, 0.017], graphite, 0.005)
  label([-1.68, 0.95, 0.805], 0.98, 0.225, 'GEARTRACE')
  label([-1.86, 0.72, 0.807], 0.61, 0.1, 'LT-240   /   04', '#f8b137', '#191f23')
  box([-0.1, 1.399, 0.01], [5.3, 0.14, 1.98], rail, 0.038)
  box([-0.1, 1.47, 0.01], [5.25, 0.035, 1.93], graphite)
  for (const x of [-2.45, 2.25]) box([x, 1.35, 0.99], [0.26, 0.15, 0.025], orange)
  // Slotted conveyor extrusions, textured belt and guides.
  target = groups.feed
  box([0, 1.61, 0.54], [7.6, 0.25, 0.95], black, 0.04)
  box([0, 1.755, 0.54], [7.52, 0.09, 0.89], tire, 0.04)
  for (let x = -3.71; x < 3.74; x += 0.128) box([x, 1.803, 0.54], [0.012, 0.007, 0.78], graphite)
  for (const z of [0.055, 1.026]) {
    box([0, 1.59, z], [7.65, 0.272, 0.075], steel, 0.022)
    for (const y of [1.53, 1.65]) box([0, y, z + 0.039], [7.46, 0.022, 0.01], graphite)
    for (const x of [-3.7, 3.7]) {
      box([x, 1.6, z], [0.29, 0.31, 0.124], black, 0.055)
      cyl([x, 1.6, z + 0.075], 0.094, 0.042, rail, 'z')
      cyl([x, 1.6, z + 0.105], 0.049, 0.03, graphite, 'z', 8)
    }
  }
  for (const x of [-3.7, 3.7]) cyl([x, 1.622, 0.54], 0.168, 0.9, tire, 'z')
  for (const z of [0.228, 0.87]) {
    cyl([0, 1.971, z], 0.022, 7.25, rail, 'x')
    cyl([0, 2.086, z], 0.02, 7.25, rail, 'x')
    for (const x of [-3.33, -1.68, 0.06, 1.72, 3.32]) {
      const front = z > 0.5
      const zp = front ? 1.102 : -0.042
      box([x, 1.65, zp], [0.16, 0.22, 0.12], black, 0.02)
      cyl([x, 1.858, zp], 0.026, 0.5, rail)
      cyl([x, 2.037, (zp + z) / 2], 0.03, Math.abs(zp - z) + 0.08, steel, 'z')
      box([x, 2.027, z], [0.088, 0.19, 0.059], graphite, 0.008)
      if (front) bolt(x, 1.63, 1.165)
    }
  }
  for (const x of [-3.04, -2.38, -1.72, -1.06, 0.97, 1.63, 2.29, 2.95]) {
    cyl([x, 2.053, 0.54], 0.168, 0.48, glass)
    shape(new T.CylinderGeometry(0.086, 0.165, 0.12, 24), glass, [x, 2.346, 0.54])
    cyl([x, 2.418, 0.54], 0.078, 0.084, rail)
    cyl([x, 2.48, 0.54], 0.1, 0.084, black)
    if (x > 0) {
      cyl([x, 2.08, 0.54], 0.171, 0.285, ivory)
      cyl([x, 2.17, 0.54], 0.173, 0.042, orange)
    }
  }
  // Label applicator and freely suspended stock/take-up spools.
  target = groups.head
  for (const x of [-1.45, 0.95]) {
    box([x, 2.53, -0.74], [0.24, 2.09, 0.23], steel, 0.015)
    for (const dx of [-0.065, 0.065]) box([x + dx, 2.56, -0.622], [0.025, 1.99, 0.01], graphite)
    box([x, 1.579, -0.74], [0.47, 0.17, 0.48], graphite, 0.045)
  }
  box([-0.25, 3.15, -0.47], [3.15, 1.21, 0.37], white, 0.12)
  box([-0.25, 3.15, -0.258], [3.02, 1.09, 0.09], graphite, 0.09)
  box([-0.25, 3.67, -0.2], [2.77, 0.063, 0.07], orange, 0.01)
  for (const [x, y, r] of [
    [-1.16, 3.54, 0.69],
    [0.62, 3.58, 0.5],
  ]) {
    cyl([x, y, -0.048], r + 0.042, 0.085, black, 'z', 64)
    cyl([x, y, 0.182], r, 0.41, x < 0 ? ivory : body, 'z', 64)
    cyl([x, y, 0.4], r * 0.984, 0.03, x < 0 ? white : steel, 'z', 64)
    for (const k of [0.45, 0.63, 0.84, 0.95])
      shape(new T.TorusGeometry(r * k, 0.004, 6, 64), x < 0 ? steel : graphite, [x, y, 0.421])
    cyl([x, y, 0.446], r * 0.34, 0.077, black, 'z', 40)
    cyl([x, y, 0.502], r * 0.23, 0.045, rail, 'z', 32)
    cyl([x, y, 0.557], 0.087, 0.08, orange, 'z', 8)
    cyl([x, y, 0.61], 0.034, 0.04, black, 'z', 8)
  }
  const rollPoints = [
    [-1.66, 2.79],
    [-1.17, 2.68],
    [-0.62, 2.87],
    [-0.29, 2.66],
    [0.12, 2.66],
    [0.64, 2.82],
    [1.04, 2.78],
  ]
  for (const [x, y] of rollPoints) {
    cyl([x, y, 0.023], 0.088, 0.59, steel, 'z')
    cyl([x, y, 0.302], 0.102, 0.04, black, 'z')
    cyl([x, y, 0.345], 0.04, 0.058, rail, 'z', 8)
  }
  for (const [x1, y1, x2, y2] of [
    [-1.84, 3.54, -1.75, 2.72],
    [-1.75, 2.72, -1.18, 2.576],
    [-1.18, 2.576, -0.61, 2.97],
    [-0.61, 2.97, -0.28, 2.57],
    [-0.28, 2.57, 0.12, 2.57],
    [0.12, 2.57, 0.64, 2.927],
    [0.64, 2.927, 1.13, 2.8],
    [1.13, 2.8, 1.12, 3.58],
  ]) {
    box([(x1 + x2) / 2, (y1 + y2) / 2, 0.08], [Math.hypot(x2 - x1, y2 - y1), 0.027, 0.33], ivory, 0, [
      0,
      0,
      Math.atan2(y2 - y1, x2 - x1),
    ])
  }
  box([-0.065, 2.35, 0.27], [0.44, 0.29, 0.74], graphite, 0.038)
  box([-0.065, 2.345, 0.666], [0.43, 0.268, 0.068], orange, 0.025)
  for (const x of [-0.2, 0.05]) bolt(x, 2.35, 0.703)
  cyl([0.255, 2.183, 0.38], 0.101, 0.7, tire)
  box([-0.29, 3.4, 0.02], [0.29, 0.29, 0.49], body, 0.035)
  cyl([-0.29, 3.4, 0.279], 0.09, 0.09, graphite, 'z')
  line(
    [
      [1.18, 3.23, -0.48],
      [1.55, 3.13, -0.68],
      [1.38, 2.24, -0.78],
      [1.24, 1.56, -0.74],
    ],
    tire,
    0.045,
  )
  // Optical fork and indicator.
  target = groups.sensor
  box([-1.98, 2.06, 0.02], [0.114, 0.78, 0.136], rail, 0.02)
  box([-1.98, 2.395, 0.121], [0.347, 0.3, 0.266], graphite, 0.04)
  box([-1.98, 2.399, 0.266], [0.28, 0.21, 0.046], black, 0.02)
  cyl([-1.98, 2.4, 0.296], 0.075, 0.044, blue, 'z')
  cyl([-1.98, 2.4, 0.35], 0.027, 0.06, red, 'z')
  cyl([-1.98, 2.4, 0.585], 0.008, 0.4, beam, 'z')
  box([-2.07, 2.568, 0.16], [0.072, 0.031, 0.056], led)
  line(
    [
      [-2, 2.42, -0.04],
      [-2.25, 2.3, -0.3],
      [-2.18, 1.8, -0.41],
      [-2.12, 1.49, -0.41],
    ],
    tire,
    0.026,
  )
  target = groups.control
  cyl([2.08, 2.303, -0.73], 0.096, 1.65, steel)
  cyl([2.08, 1.565, -0.73], 0.2, 0.166, black)
  box([2.079, 3.115, -0.326], [1.16, 0.924, 0.317], graphite, 0.075)
  box([2.079, 3.159, -0.151], [1.027, 0.633, 0.047], black, 0.034)
  box([2.079, 3.159, -0.122], [0.93, 0.531, 0.012], blue)
  label([2.078, 3.298, -0.112], 0.89, 0.176, 'LT–240    18.0', '#173b43', '#baf4ee')
  for (let k = 0; k < 4; k++)
    box([1.894, 3.149 - 0.065 * k, -0.103], [0.49 - k * 0.065, 0.023, 0.012], white)
  box([2.343, 3.033, -0.106], [0.28, 0.222, 0.01], orange)
  for (const [x, m] of [
    [1.818, led],
    [2.055, steel],
    [2.317, red],
  ] as const) {
    cyl([x, 2.79, -0.155], 0.067, 0.062, black, 'z')
    cyl([x, 2.79, -0.102], 0.052, 0.074, m, 'z')
  }
  cyl([2.07, 3.78, -0.515], 0.036, 0.46, rail)
  for (const [i, m] of [black, blue, orange, red, black].entries())
    cyl([2.07, 4 + i * 0.092, -0.515], 0.084, 0.089, m)
  // Batch static parts by material so each assembly stays individually pickable.
  for (const [id, group] of Object.entries(groups)) {
    const batches = new Map<T.Material, T.BufferGeometry[]>()
    for (const obj of group.children as T.Mesh[]) {
      obj.updateMatrix()
      const geom = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry
      geom.applyMatrix4(obj.matrix)
      const mat = obj.material as T.Material
      if (!batches.has(mat)) batches.set(mat, [])
      batches.get(mat)!.push(geom)
    }
    group.clear()
    for (const [m, arr] of batches) {
      const merged = mergeGeometries(arr)!
      const mesh = new T.Mesh(merged, m)
      mesh.userData.part = id
      group.add(mesh)
      for (const g of arr) g.dispose()
    }
  }
  return groups as Record<Part, T.Group>
}
