import { CanvasTexture, InstancedMesh, Matrix4, MeshLambertMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { boards, islandSigns, signTexts, wayNames } from '../data/signs'
import { island } from '../data/island'
import { groundHeight, height } from './relief'
import { gates, signs, station, ways } from './outland'
import { nameplates } from './stops'

// All lettering beyond town in one atlas: two arrows per road sign, one line per board.
export function roadSigns() {
  const plates: { lines: readonly string[], x: number, y: number, z: number, yaw: number, w: number, h: number, paint: string }[] = [
    { lines: [islandSigns.welcome], x: 22, y: island.level + 5.8, z: -150.76, yaw: 0, w: 11.6, h: 1.7, paint: '#165655' },
    { lines: [islandSigns.back], x: 22, y: island.level + 5.8, z: -151.24, yaw: Math.PI, w: 11.6, h: 1.7, paint: '#165655' },
    { lines: [islandSigns.clock], x: 22, y: island.level + 7.12, z: -335.84, yaw: 0, w: 7, h: .9, paint: '#165655' },
    { lines: [islandSigns.market], x: 100, y: island.level + 4.34, z: -194.87, yaw: 0, w: 8.4, h: 1.18, paint: '#a34231' },
    { lines: [islandSigns.square], x: -4, y: island.level + 3.4, z: -183.9, yaw: 0, w: 6.8, h: .96, paint: '#165655' },
    { lines: [islandSigns.beach], x: 141.82, y: island.level + 3.9, z: -250, yaw: -Math.PI / 2, w: 7.2, h: .95, paint: '#1d6f76' },
    { lines: [islandSigns.beach], x: 142.18, y: island.level + 3.9, z: -250, yaw: Math.PI / 2, w: 7.2, h: .95, paint: '#1d6f76' },
    ...[-1, 1].map(side => ({
      lines: [side < 0 ? islandSigns.west : islandSigns.east], x: 22 + side * 8.87, y: height({ x: 22, z: -66 }) + 3.8, z: -60.8,
      yaw: side * Math.PI / 2, w: 4.6, h: 1, paint: '#165655',
    })),
    ...signs.map(({ text, x, z, yaw }) => ({
      lines: signTexts[text], x: x + Math.sin(yaw) * .07, y: groundHeight({ x, z }) + 2.35, z: z + Math.cos(yaw) * .07, yaw, w: 2.5, h: .94, paint: '#1c5a4a',
    })),
    ...ways.map(({ text, right, x, z, yaw }) => ({
      lines: [right ? wayNames[text] + '  →' : '←  ' + wayNames[text]], x: x + Math.sin(yaw) * .07, y: groundHeight({ x, z }) + 2.35, z: z + Math.cos(yaw) * .07, yaw, w: 2.5, h: .94, paint: '#7a5a22',
    })),
    ...gates.flatMap(({ x, z }) => [-1, 1].map(side => ({
      lines: [boards.town], x: x + side * .17, y: height({ x, z }) + 5.35, z, yaw: side * Math.PI / 2, w: 5.6, h: .92, paint: '#7c3527',
    }))),
    { lines: [boards.station], x: station.x, y: groundHeight(station) + 3.35, z: station.z - 3.02, yaw: Math.PI, w: 6.4, h: .8, paint: '#b43f30' },
    ...nameplates.map(({ text, up, base, ...place }) => ({ ...place, y: height(base) + up, lines: [boards[text]] })),
  ]
  // Four plates to a row, each drawn as if it were 1024 by 192.
  const canvas = document.createElement('canvas'), row = 192, columns = 4, rows = Math.ceil(plates.length / columns)
  canvas.width = 512 * columns
  canvas.height = row / 2 * rows
  const ctx = canvas.getContext('2d')!
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  plates.forEach(({ lines, paint }, i) => {
    const y = 0
    ctx.setTransform(.5, 0, 0, .5, 512 * (i % columns), row / 2 * Math.floor(i / columns))
    ctx.fillStyle = paint
    ctx.fillRect(0, y, 1024, row)
    ctx.strokeStyle = '#f5ecd2'
    ctx.lineWidth = 8
    ctx.strokeRect(12, y + 12, 1000, row - 24)
    ctx.fillStyle = '#fff6dd'
    ctx.font = `bold ${lines.length > 1 ? 66 : 112}px "Trebuchet MS", sans-serif`
    lines.forEach((line, k) => ctx.fillText(line, 512, y + row * (k + .5 + (lines.length > 1 ? (k ? -.09 : .11) : .02)) / lines.length, 950))
  })
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  // Reflective paint stays readable after dark.
  const material = new MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .22 })
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
      #include <uv_vertex>
      vMapUv = vec2((mod(float(gl_InstanceID), ${columns}.) + vMapUv.x) / ${columns}., 1. - (floor(float(gl_InstanceID) / ${columns}.) + 1. - vMapUv.y) / ${rows}.);
      vEmissiveMapUv = vMapUv;
    `)
  }
  const mesh = new InstancedMesh(new PlaneGeometry(), material, plates.length)
  plates.forEach(({ x, y, z, yaw, w, h }, i) =>
    mesh.setMatrixAt(i, new Matrix4().makeRotationY(yaw).scale({ x: w, y: h, z: 1 } as never).setPosition(x, y, z)))
  mesh.name = 'signs'
  return mesh
}
