import { Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, Matrix4, RedFormat, RepeatWrapping, Vector3, type Texture } from 'three'

// Uniforms shared by reference between every material that reacts to weather and time.
export const climate = {
  wet: { value: 0 }, // 0 dry, 1 soaked
  rain: { value: 0 },
  night: { value: 0 },
  seconds: { value: 0 },
  sheen: { value: new Color('#cfe0ee') }, // sky colour mirrored by wet ground
  sun: { value: new Vector3(0, 1, 0) },
  // Picture of the surroundings as wet ground sees them, see puddles.ts.
  scene: { value: null as Texture | null },
  sceneView: { value: new Matrix4() },
  sceneLevel: { value: 0 },
  sceneOn: { value: 0 },
}

// Chance laid out once in a picture: reading it costs a fraction of working it out for every pixel, and
// from afar it blurs instead of flickering.
const chance = 256, dots = new Uint8Array(chance * chance)
for (let i = 0, seed = 7; i < dots.length; i++) dots[i] = (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 24
// The same number, 0..1, for whoever needs to know what the ground looks like without drawing it.
export const dotAt = (i: number, j: number) => dots[(j & chance - 1) * chance + (i & chance - 1)]! / 255
const speckle = (() => {
  const picture = new DataTexture(dots, chance, chance, RedFormat)
  picture.wrapS = picture.wrapT = RepeatWrapping
  picture.magFilter = LinearFilter
  picture.minFilter = LinearMipmapLinearFilter
  picture.generateMipmaps = true
  picture.needsUpdate = true
  return { value: picture }
})()

export const climateUniforms = `
  uniform sampler2D speckle;
  uniform float wet;
  uniform float rain;
  uniform float night;
  uniform float seconds;
  uniform vec3 sheen;
  float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float grain(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return texture2D(speckle, (i + f + .5) / ${chance}.).r;
  }
  // As sharp far away as it is close by.
  float crisp(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return textureLod(speckle, (i + f + .5) / ${chance}., 0.).r;
  }
`
// Wet ground, for fragment shaders only. Goes after the uniforms.
export const wetGround = `
  uniform sampler2D sceneMap;
  uniform mat4 sceneView;
  uniform float sceneLevel;
  uniform float sceneOn;
  // The surroundings mirrored in still water at the end of a sightline, over the colour of the sky.
  vec3 mirrored(vec3 sight, vec2 tilt, float blur) {
    // The sky darkens towards the zenith.
    vec3 air = sheen * mix(1.04, .7, smoothstep(.1, .8, -normalize(sight).y));
    if (sceneOn < .01 || sight.y > -.001) return air;
    vec4 seen = sceneView * vec4(cameraPosition + sight * (sceneLevel - cameraPosition.y) / sight.y, 1.);
    vec4 around = textureLod(sceneMap, clamp(seen.xy / seen.w + tilt, .002, .998), blur);
    return mix(air, around.rgb / max(around.a, .001), min(1., around.a) * sceneOn);
  }
  // Darker soaked surface, everything around reflected at grazing angles, puddles and drop rings.
  vec3 soak(vec3 color, vec2 at, float amount, vec3 n, vec3 toEye) {
    if (amount < .01) return color;
    float pool = smoothstep(.6, .67, crisp(at * .37) * .72 + crisp(at * 1.3) * .28) * smoothstep(.0, .45, amount);
    vec3 sight = (vec4(-toEye, 0.) * viewMatrix).xyz, soaked = color * mix(1., .56, amount);
    float facing = clamp(dot(n, normalize(toEye)), 0., 1.), level = clamp(-normalize(sight).y, 0., 1.);
    vec2 grit = vec2(grain(at * 13.), grain(at * 11. + 5.)) - .5, breeze = vec2(grain(at * 2.1 + seconds * .7), grain(at * 2.3 - seconds * .6 + 31.)) - .5;
    // Two crossed layers of drops: rings that spread, bend the picture and fade. Only close by.
    float ring = 0., close = rain * smoothstep(19., 5., length(toEye));
    vec2 tilt = vec2(0.);
    if (close > .01) for (int i = 0; i < 2; i++) {
      vec2 grid = at * (i == 0 ? 3.4 : 2.3) + float(i) * 7.7, tile = fract(grid) - .5, id = floor(grid);
      float beat = fract(seconds * (i == 0 ? 1.4 : 1.1) + hash21(id));
      vec2 away = tile - (vec2(hash21(id + 7.), hash21(id + 3.)) - .5) * .5;
      float d = length(away), wave = smoothstep(.055, .0, abs(d - beat * .3)) * (1. - beat);
      ring += wave;
      tilt += away / max(d, .01) * wave;
    }
    // Rough asphalt smears the picture; still water shows it whole. Most pixels need just one of them.
    vec3 wetted = soaked;
    if (pool < 1.) {
      float film = amount * (.04 + .5 * pow(1. - facing, 3.5));
      wetted = mix(soaked, mirrored(sight, breeze * .012 + grit * vec2(.012, .05), 2.6), min(film, .7) * (1. - pool));
    }
    if (pool > 0.) {
      float glass = pool * (.2 + .7 * pow(1. - level, 3.2));
      wetted = mix(wetted, mix(soaked * .55, mirrored(sight, breeze * .006 * (.3 + rain) + tilt * .02 * close, 0.), clamp(glass, 0., .92)), pool);
    }
    return wetted + sheen * ring * close * mix(.07, .26, pool);
  }
`
export const bindClimate = (uniforms: Record<string, { value: unknown }>) => {
  const { wet, rain, night, seconds, sheen, scene, sceneView, sceneLevel, sceneOn } = climate
  Object.assign(uniforms, { speckle, wet, rain, night, seconds, sheen, sceneMap: scene, sceneView, sceneLevel, sceneOn })
}
