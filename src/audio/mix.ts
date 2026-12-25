export type Riding = {
  speed: number // m/s, never negative
  effort?: number, wet?: number, corner?: number, rough?: number // 0..1
  braking?: boolean, towed?: boolean
  draft?: number // 0..1 behind something tall
  aloft?: boolean // both wheels off the ground
  grade?: number // rise per horizontal metre
}

// How loud and how bright each part of the bicycle sounds; what the tyres say about the ground is in
// floors.ts. Levels are linear gains, frequencies in Hz.
export function bikeMix({ speed, effort = 0, wet = 0, corner = 0, braking = false, towed = false, draft = 0 }: Riding) {
  const push = braking ? 0 : effort, fast = Math.min(1, speed / 10)
  return {
    // With nothing to pedal, the wind is what tells the speed. A turn puts one ear into it, and behind
    // something tall it hushes.
    wind: fast ** 2 * (towed ? .4 : .27) * (1 + .25 * corner) * (1 - .7 * draft),
    air: 340 + 20 * speed + 90 * corner,
    // The chain over its sprockets: faster with speed, louder with every push.
    wheel: push * Math.min(1, .35 + speed / 8) * .38,
    rate: Math.max(.45, Math.min(1.9, speed / 5)),
    // The freewheel, only while the bicycle coasts. At speed the wind takes over.
    click: !push && !braking && speed > .8 ? .05 / (1 + speed / 14) : 0,
    // Rubber on the rims, lower as they slow down and softer with water in between.
    rub: braking ? Math.min(1, speed / 3) * (.1 - .035 * wet) : 0,
    pads: 420 + 48 * speed,
  }
}
