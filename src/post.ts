import { HalfFloatType, ShaderChunk, Vector2, WebGLRenderTarget, type PerspectiveCamera, type Scene, type WebGLRenderer } from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js'
import type { Sky } from './world/sky'

let fogInstalled = false

// Upgrades Three.js fog globally to directional atmospheric scattering + height thinning:
// looking toward the sun warms the horizon mist (Mie scatter), looking away cools it slightly,
// and high alpine peaks (such as Pico del Águila) emerge into thinner, crisper mountain air.
export function installAtmosphericFog() {
  if (fogInstalled) return
  fogInstalled = true
  ShaderChunk.fog_pars_vertex = /* glsl */`
#ifdef USE_FOG
  varying float vFogDepth;
  varying vec3 vFogView;
  varying float vFogWorldY;
#endif
`
  ShaderChunk.fog_vertex = /* glsl */`
#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  vFogView = mvPosition.xyz;
  vFogWorldY = cameraPosition.y + dot( viewMatrix[1].xyz, mvPosition.xyz );
#endif
`
  ShaderChunk.fog_pars_fragment = /* glsl */`
#ifdef USE_FOG
  uniform vec3 fogColor;
  varying float vFogDepth;
  varying vec3 vFogView;
  varying float vFogWorldY;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear;
    uniform float fogFar;
  #endif
#endif
`
  ShaderChunk.fog_fragment = /* glsl */`
#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
  #else
    float heightThin = mix( 1.12, 0.56, smoothstep( 5.0, 110.0, vFogWorldY ) );
    float fogSpan = max( 1.0, fogFar - fogNear );
    float fogDist = max( 0.0, vFogDepth - fogNear );
    float linearFog = clamp( fogDist / fogSpan, 0.0, 1.0 );
    float aerialFog = 1.0 - exp( - fogDist * heightThin * ( 2.25 / fogSpan ) );
    float fogFactor = clamp( mix( linearFog, aerialFog, 0.72 ), 0.0, 1.0 );
  #endif

  vec3 atmoColor = fogColor;
  #if ( defined( LAMBERT ) || defined( STANDARD ) || defined( PHONG ) || defined( TOON ) ) && NUM_DIR_LIGHTS > 0
    vec3 fogRay = normalize( vFogView );
    float sunAlign = max( dot( fogRay, directionalLights[ 0 ].direction ), 0.0 );
    vec3 sunLight = directionalLights[ 0 ].color;
    float sunPower = clamp( length( sunLight ) * 0.26, 0.0, 1.0 );
    float fogLuma = max( fogColor.r, max( fogColor.g, fogColor.b ) );
    vec3 warmHaze = normalize( sunLight + vec3( 0.001 ) ) * max( fogLuma * 1.18, 0.18 );
    vec3 coolHaze = fogColor * vec3( 0.93, 0.98, 1.06 );
    float scatter = ( pow( sunAlign, 5.0 ) * 0.52 + pow( sunAlign, 2.0 ) * 0.22 ) * sunPower;
    atmoColor = mix( coolHaze, mix( fogColor, warmHaze, 0.72 ), clamp( scatter, 0.0, 0.85 ) );
  #endif

  gl_FragColor.rgb = mix( gl_FragColor.rgb, atmoColor, fogFactor );
#endif
`
}

// Gentle, time-of-day aware bloom parameters: crisp daytime surfaces, warm sunset glow, cozy night halos.
export function bloomParams(sky: Pick<Sky, 'night' | 'rain' | 'cover' | 'sun'>) {
  const lowSun = Math.max(0, 1 - sky.sun.y * 2.4) * (1 - sky.night) * (1 - sky.cover * .75)
  const strength = .19 + .15 * lowSun + .24 * sky.night - .05 * sky.cover * (1 - sky.night)
  const threshold = Math.max(.74, 1.02 - .12 * lowSun - .24 * sky.night)
  const radius = Math.min(.88, .54 + .14 * lowSun + .18 * sky.night + .1 * sky.rain)
  const exposure = 1.02 + .06 * lowSun + .08 * sky.night
  return { strength: Math.max(.12, strength), threshold, radius, exposure }
}

export function createPost(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, enabled: boolean) {
  if (!enabled) {
    return {
      enabled: false,
      resize() { /* Direct rendering uses renderer.setSize. */ },
      update(sky: Pick<Sky, 'night' | 'rain' | 'cover' | 'sun'>) {
        renderer.toneMappingExposure = bloomParams(sky).exposure
      },
      render() { renderer.render(scene, camera) },
      dispose() { /* Nothing to dispose. */ },
    }
  }

  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 })
  const composer = new EffectComposer(renderer, target)
  composer.setPixelRatio(1)
  const renderPass = new RenderPass(scene, camera)
  const bloom = new UnrealBloomPass(new Vector2(1, 1), .22, .56, 1.0)
  const output = new OutputPass()
  const fxaa = new ShaderPass(FXAAShader)
  fxaa.enabled = false
  composer.addPass(renderPass)
  composer.addPass(bloom)
  composer.addPass(output)
  composer.addPass(fxaa)

  return {
    enabled: true,
    resize(w: number, h: number, ratio: number, scale: number) {
      // Prefer crisp hardware MSAA 4x; only fall back to FXAA when dynamic scaling lowers MSAA.
      const width = Math.max(1, Math.round(w * ratio * scale))
      const height = Math.max(1, Math.round(h * ratio * scale))
      const samples = scale >= .85 ? 4 : 2
      for (const buffer of [composer.readBuffer, composer.writeBuffer]) {
        if (buffer.samples !== samples) {
          buffer.dispose()
          buffer.samples = samples
        }
      }
      composer.setSize(width, height)
      fxaa.enabled = samples < 4
      fxaa.material.uniforms['resolution']!.value.set(1 / width, 1 / height)
      // At sustained load, skip the blur chain while keeping HDR and tone mapping.
      bloom.enabled = scale >= .77
      if (bloom.enabled && scale < 1) bloom.setSize(Math.ceil(width / 2), Math.ceil(height / 2))
    },
    update(sky: Pick<Sky, 'night' | 'rain' | 'cover' | 'sun'>) {
      const p = bloomParams(sky)
      bloom.strength = p.strength
      bloom.threshold = p.threshold
      bloom.radius = p.radius
      renderer.toneMappingExposure = p.exposure
    },
    render() {
      composer.render()
    },
    dispose() {
      bloom.dispose()
      output.dispose()
      fxaa.dispose()
      target.dispose()
      composer.dispose()
    },
  }
}
