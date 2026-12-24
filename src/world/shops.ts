import { CanvasTexture, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { shopNames } from '../data/shops'
import { homes } from './layout'
import { height } from './relief'

export function shopSigns() {
  // One atlas and one draw call for all enamel signs.
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 128 * homes.length
  const ctx = canvas.getContext('2d')!
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  shopNames.forEach((name, i) => {
    const y = i * 128
    ctx.fillStyle = ['#233d39', '#803e31', '#293b4b', '#41302a'][i % 4]!
    ctx.fillRect(0, y, 1024, 128)
    ctx.strokeStyle = '#caa265'
    ctx.lineWidth = 3
    ctx.strokeRect(12, y + 10, 1000, 108)
    ctx.fillStyle = '#ffe9be'
    ctx.font = i % 2 ? 'bold 68px Georgia' : 'bold 64px Georgia'
    ctx.fillText(name, 512, y + 68, 836)
    for (const x of [55, 969]) {
      ctx.save()
      ctx.translate(x, y + 64)
      ctx.rotate(Math.PI / 4)
      ctx.fillRect(-10, -10, 20, 20)
      ctx.restore()
    }
  })
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  const material = new MeshBasicMaterial({ map })
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
      #include <uv_vertex>
      vMapUv.y = 1. - (float(gl_InstanceID) + 1. - vMapUv.y) / ${homes.length}.;
    `)
  }
  const signs = new InstancedMesh(new PlaneGeometry(4.44, .54), material, homes.length)
  homes.forEach(([x, z, yaw], i) => {
    const matrix = new Matrix4().makeRotationY(yaw + Math.PI / 2)
    matrix.setPosition(x + 3.23 * Math.cos(yaw), height({ x, z }) + 3.18, z - 3.23 * Math.sin(yaw))
    signs.setMatrixAt(i, matrix)
  })
  return signs
}
