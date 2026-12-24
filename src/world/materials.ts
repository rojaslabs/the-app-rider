import { block } from './block'
import { bindClimate, climate, climateUniforms, wetGround } from './climate'
import { MeshLambertMaterial, MeshStandardMaterial, Vector3, Vector4, type Texture } from 'three'

// Shade the existing triangles so a shadow also conforms to kerbs and ramps.
export class StreetMaterial extends MeshLambertMaterial {
  readonly axle = new Vector4()
  readonly pedestrian = new Vector3()

  constructor(map: Texture) {
    super({ map, flatShading: true })
    this.onBeforeCompile = shader => {
      shader.uniforms.axle = { value: this.axle }
      shader.uniforms.pedestrian = { value: this.pedestrian }
      bindClimate(shader.uniforms)
      shader.vertexShader = 'attribute vec3 biome;\nattribute float bank;\nvarying float vBank;\nvarying vec3 vBiome;\nvarying vec2 groundXZ;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\ngroundXZ = position.xz;\nvBiome = biome;\nvBank = bank;')
      shader.fragmentShader = `
        varying vec2 groundXZ;
        varying vec3 vBiome;
        varying float vBank;
        uniform vec4 axle;
        uniform vec3 pedestrian;
      ` + climateUniforms + wetGround + shader.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        // Beyond the painted town the land takes its colour from the terrain itself.
        vec2 rim = min(vMapUv, 1. - vMapUv);
        float painted = smoothstep(.0, .05, min(rim.x, rim.y));
        float broad = grain(groundXZ * .23), fine = grain(groundXZ * 1.9), blade = grain(groundXZ * 9.);
        vec3 land = vBiome * (.76 + .22 * broad + .16 * fine + .12 * blade);
        diffuseColor.rgb = mix(land, diffuseColor.rgb, painted);
        // Gravel and wet stones along the brooks.
        float shingle = grain(groundXZ * 4.3) * .6 + grain(groundXZ * 11.) * .4;
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.2, .165, .12), vec3(.47, .4, .3), shingle), smoothstep(.3, .62, vBank + (broad - .5) * .35 + (shingle - .5) * .2));
      `).replace('#include <opaque_fragment>', `
        vec2 offsetXZ = groundXZ - axle.xy;
        float along = dot(offsetXZ, axle.zw);
        float across = dot(offsetXZ, vec2(axle.w, -axle.z));
        float wheel = length(vec2(across * 4., (abs(along)-.59) * 2.8));
        float contact = 1. - smoothstep(.0, 1., wheel);
        float bicycle = 1. - smoothstep(.0, 1., length(vec2(across * 1.65, along * .83)));
        float walker = 1. - smoothstep(.0, .67, length(groundXZ - pedestrian.xy));
        outgoingLight *= 1. - max(.46 * contact + .35 * bicycle, pedestrian.z * walker * .56);
        vec2 bend = vec2(abs(groundXZ.x - ${block.x.toFixed(1)}) - ${(block.w - block.r).toFixed(1)}, abs(groundXZ.y - ${block.z.toFixed(1)}) - ${(block.d - block.r).toFixed(1)});
        float street = abs((bend.x > 0. && bend.y > 0. ? length(bend) : max(bend.x, bend.y)) - ${block.r.toFixed(1)});
        float paved = 1. - smoothstep(4.9, 7.1, street);
        outgoingLight = soak(outgoingLight, groundXZ, wet * mix(.22, 1., paved), normal, vViewPosition);
        #include <opaque_fragment>
      `)
    }
  }
}

// Blades lean away from whatever passes and sway a little with the breeze.
export class GrassMaterial extends MeshLambertMaterial {
  readonly rider = new Vector3(1e6, 1e6, 0)

  constructor() {
    super({ flatShading: true })
    const wind = { value: 0 }
    this.onBeforeRender = () => { wind.value = performance.now() / 1000 }
    this.onBeforeCompile = shader => {
      shader.uniforms.rider = { value: this.rider }
      shader.uniforms.wind = wind
      shader.vertexShader = 'uniform vec3 rider;\nuniform float wind;\n' + shader.vertexShader.replace(
        '#include <project_vertex>', `#include <project_vertex>
        vec2 apart = instanceMatrix[3].xz - rider.xy + vec2(.001);
        float pressed = (1. - smoothstep(.2, 1.15, length(apart))) * rider.z;
        float tip = position.y + .5;
        vec3 bend = vec3(normalize(apart) * .3 * pressed, 0.).xzy;
        bend.y = -.13 * pressed;
        bend.x += .02 * sin(wind * 1.9 + instanceMatrix[3].x * .7 + instanceMatrix[3].z * .5);
        mvPosition.xyz += (viewMatrix * vec4(bend * tip, 0.)).xyz;
        gl_Position = projectionMatrix * mvPosition;`)
    }
  }
}

// Leaves stir in the breeze, rustle when something brushes past at their height and
// shake hard around a knock on the trunk.
export class FoliageMaterial extends MeshLambertMaterial {
  readonly rider = new Vector4(1e6, 1e6, 0, 0) // x, z, pace 0..1, ground height
  readonly shake = new Vector3(1e6, 1e6, 0) // x, z, strength 0..1

  constructor() {
    super({ flatShading: true })
    const wind = { value: 0 }
    this.onBeforeRender = () => { wind.value = performance.now() / 1000 }
    this.onBeforeCompile = shader => {
      shader.uniforms.wind = wind
      shader.uniforms.rider = { value: this.rider }
      shader.uniforms.shake = { value: this.shake }
      shader.vertexShader = 'uniform float wind;\nuniform vec4 rider;\nuniform vec3 shake;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vec4 base = instanceMatrix[3];
        float phase = base.x * .48 + base.z * .31;
        transformed.x += .021 * sin(wind * 1.65 + phase + position.y) * (position.y + .5);
        float brushed = (1. - smoothstep(.5, 2., distance(base.xz, rider.xy))) * rider.z * step(base.y - rider.w, 1.7);
        float knocked = (1. - smoothstep(1.4, 3.6, distance(base.xz, shake.xy))) * shake.z;
        transformed.xz += (.17 * brushed + .15 * knocked)
          * vec2(sin(wind * 27. + phase * 9. + position.y * 2.), cos(wind * 23. + phase * 7.));
      `)
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',
        'outgoingLight += diffuseColor.rgb * .085;\n#include <opaque_fragment>')
    }
  }
}

// Lamps and lanterns: pale by day, bright once it gets dark.
export function lampGlow() {
  const glow = new MeshLambertMaterial()
  glow.onBeforeCompile = shader => {
    shader.uniforms.night = climate.night
    shader.fragmentShader = 'uniform float night;\n' + shader.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.9, .12 + .88 * night);\n#include <opaque_fragment>')
  }
  return glow
}

export function windowGlass() {
  const glass = new MeshStandardMaterial({ roughness: .21, metalness: .18 })
  glass.onBeforeCompile = shader => {
    shader.uniforms.night = climate.night
    shader.vertexShader = 'varying float lit;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nlit = step(.34, fract(sin(dot(floor(instanceMatrix[3].xyz * 1.7), vec3(12.9, 78.2, 37.7))) * 4375.5));')
    shader.fragmentShader = 'uniform float night;\nvarying float lit;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 reflected = transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition), normal), viewMatrix);
      float grazing = pow(1. - max(dot(normal, normalize(vViewPosition)),0.), 3.);
      float skyline = .09 + .08*sin(reflected.x*14.) + .04*sin(reflected.z*41.);
      vec3 tint = mix(vec3(.013,.026,.029), vec3(.19,.29,.32),
        smoothstep(skyline-.06, skyline+.06, reflected.y));
      outgoingLight = outgoingLight*.56 + tint*(.57 + grazing)*(1. - .8*night) + vec3(1.,.56,.2)*night*lit*.95;
      #include <opaque_fragment>
    `)
  }
  return glass
}

export function masonry() {
  const wall = new MeshStandardMaterial({ roughness: .94 })
  wall.onBeforeCompile = shader => {

    shader.vertexShader = 'varying vec2 wallPoint;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 local = position * vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      wallPoint = vec2(abs(normal.x) > .5 ? local.z : local.x, local.y + length(instanceMatrix[1].xyz)*.5);
    `)
    shader.fragmentShader = 'varying vec2 wallPoint; \n' +
      shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec2 grid = wallPoint / vec2(.49,.215);
      grid.x += mod(floor(grid.y),2.)*.5;
      vec2 edge = min(fract(grid),1.-fract(grid));
      vec2 grout = smoothstep(vec2(.005,.018),vec2(.023,.056),edge);

      float variation = fract(sin(dot(floor(grid),vec2(7.1,83.5)))*1589.3);
      float seam = (1.-grout.x*grout.y)*(1.-smoothstep(10.,27.,length(vViewPosition)));
      diffuseColor.rgb *= .93 + .16*variation;
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.32,.25,.18),seam*.38);
      diffuseColor.rgb *= .58+.42*smoothstep(.0,1.1,wallPoint.y);
    `)
  }
  return wall
}
