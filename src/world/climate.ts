import { Color, Vector3 } from 'three'

// Uniforms shared by reference between every material that reacts to weather and time.
export const climate = {
  wet: { value: 0 }, // 0 dry, 1 soaked
  rain: { value: 0 },
  night: { value: 0 },
  seconds: { value: 0 },
  sheen: { value: new Color('#cfe0ee') }, // sky colour mirrored by wet ground
  sun: { value: new Vector3(0, 1, 0) },
}

export const climateUniforms = `
  uniform float wet;
  uniform float rain;
  uniform float night;
  uniform float seconds;
  uniform vec3 sheen;
  float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float grain(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash21(i), hash21(i + vec2(1., 0.)), f.x), mix(hash21(i + vec2(0., 1.)), hash21(i + 1.), f.x), f.y);
  }
  // Darker soaked surface, sky reflected at grazing angles, puddles and drop rings.
  vec3 soak(vec3 color, vec2 at, float amount, vec3 n, vec3 toEye) {
    if (amount < .01) return color;
    float pool = smoothstep(.6, .7, grain(at * .37) * .72 + grain(at * 1.3) * .28) * amount;
    vec2 tile = fract(at * 3.4) - .5, id = floor(at * 3.4);
    float beat = fract(seconds * 1.4 + hash21(id));
    float d = length(tile - (vec2(hash21(id + 7.), hash21(id + 3.)) - .5) * .5);
    float ring = smoothstep(.045, .0, abs(d - beat * .28)) * (1. - beat) * rain * smoothstep(17., 5., length(toEye));
    float grazing = pow(1. - clamp(dot(n, normalize(toEye)), 0., 1.), 3.5);
    vec3 soaked = color * mix(1., .56, amount);
    return mix(soaked, sheen, clamp(amount * (.05 + .5 * grazing) + pool * (.13 + .5 * grazing), 0., .82)) + sheen * ring * .3;
  }
`
export const bindClimate = (uniforms: Record<string, { value: unknown }>) => {
  const { wet, rain, night, seconds, sheen } = climate
  Object.assign(uniforms, { wet, rain, night, seconds, sheen })
}
