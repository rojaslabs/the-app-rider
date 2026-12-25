import { CylinderGeometry, ExtrudeGeometry, Shape, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import type { Workshop } from './cars'
import { fuse } from './fuse'

// The special ones of the fleet, each with an outline that cannot be mistaken from sixty metres away.
// Yellow is only for what a rider can hold on to: a rope (rope.ts) or this bar behind the tail.
const at = (x: number, y: number, z: number) => new Vector3(x, y, z)
const sides = [-1, 1] as const
export const yellow = '#f4c21f'

export function rail({ material, add, bar }: Workshop, length: number, { rope, height, rail = 1 }: { rope: number, height: number, rail?: number }) {
  const skin = Object.assign(material(yellow, .5, .1), { emissiveIntensity: .14 }), z = -length / 2, end = z - rope
  skin.emissive.set(yellow)
  bar(skin, at(-rail - .1, height, end), at(rail + .1, height, end), .032)
  for (const side of sides) {
    add(new SphereGeometry(.05, 8, 6), skin, side * (rail + .1), height, end)
    bar(skin, at(side * rail * .72, height, end), at(side * rail * .72, height, z + .1), .028)
    bar(skin, at(side * rail * .72, height, end + .12), at(side * rail * .72, height - .42, z + .06), .02)
  }
}

// Big wheels behind, small ones in front, a chimney and a round bale on its forks.
export function tractor(shop: Workshop, colour: string) {
  const { loose, material, lamps, glass, chrome, rubber, trim, add, box, oval, bar, hull } = shop
  const paint = material(colour, .45, .15), cream = material('#efe2c4', .55, .05), straw = material('#c4a873', .95), twine = material('#a58955', .95)
  function wheel(side: number, x: number, z: number, radius: number, thick: number) {
    const rim = radius - thick
    add(new TorusGeometry(rim, thick, 6, 16), rubber, side * x, radius, z).rotation.y = Math.PI / 2
    add(new CylinderGeometry(rim * .86, rim * .86, thick * .9, 14), cream, side * x, radius, z).rotation.z = Math.PI / 2
    add(new CylinderGeometry(rim * .34, rim * .42, thick * 1.5, 10), paint, side * x, radius, z).rotation.z = side * -Math.PI / 2
    // Lugs that bite into the mud.
    const n = Math.round(radius * 20)
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, lug = box(rubber, thick * 1.7, .07, .09, side * x, radius + Math.cos(a) * (radius - .045), z + Math.sin(a) * (radius - .045), .01)
      lug.rotation.set(a, side * (i % 2 ? .35 : -.35), 0)
    }
  }
  box(trim, .46, .5, 2.7, 0, .82, .6, .05)
  box(trim, 1.5, .24, .3, 0, .84, -.95, .05)
  box(trim, 1.3, .14, .16, 0, .5, 1.5, .04)
  // Bonnet, narrow and long, with its grille and two eyes.
  const nose = new Shape()
  nose.moveTo(.2, .98)
  nose.lineTo(2.02, .98)
  nose.quadraticCurveTo(2.2, 1.05, 2.16, 1.4)
  nose.quadraticCurveTo(2.08, 1.6, 1.7, 1.64)
  nose.lineTo(.2, 1.72)
  hull(nose, paint, .78, .12)
  box(trim, .5, .5, .05, 0, 1.24, 2.17, .02)
  for (const y of [1.08, 1.2, 1.32, 1.44]) box(chrome, .46, .025, .03, 0, y, 2.2, .008)
  for (const side of sides) {
    oval(lamps.front, .1, .1, .05, side * .3, 1.5, 2.13)
    for (const z of [.7, .95, 1.2]) box(trim, .02, .22, .07, side * .39, 1.3, z, .006)
    box(cream, .015, .05, 1.5, side * .392, 1.52, 1.2, .005)
    wheel(side, .72, 1.42, .47, .13)
    wheel(side, .83, -.95, .84, .2)
    // Broad mudguards over the big wheels.
    const guard = new Shape()
    guard.absarc(-.95, .84, 1, -.12, Math.PI * .82, false)
    guard.absarc(-.95, .84, .91, Math.PI * .82, -.12, true)
    hull(guard, paint, .46, .03, side * .8)
    box(lamps.rear, .16, .1, .05, side * .86, 1.32, -1.86, .02)
  }
  // Cab: a tall glass box under a cream roof.
  const panes = new Shape()
  panes.moveTo(.3, 1.3)
  panes.lineTo(.16, 2.5)
  panes.lineTo(-.98, 2.5)
  panes.lineTo(-1.02, 1.3)
  hull(panes, glass, 1.16, .04)
  box(paint, 1.2, .5, 1.3, 0, 1.24, -.36, .05)
  for (const side of sides) {
    bar(paint, at(side * .58, 1.3, .3), at(side * .58, 2.52, .16), .045)
    bar(paint, at(side * .58, 1.3, -1.02), at(side * .58, 2.52, -.98), .05)
    bar(paint, at(side * .59, 1.3, -.42), at(side * .59, 2.52, -.42), .03)
    bar(trim, at(side * .6, 2, .28), at(side * .86, 2.05, .34), .018)
    box(trim, .05, .3, .18, side * .88, 2.02, .34, .02)
  }
  box(cream, 1.46, .13, 1.62, 0, 2.58, -.4, .06)
  box(cream, 1.16, .1, 1.3, 0, 2.67, -.4, .05)
  add(new CylinderGeometry(.075, .085, .15, 10), material('#e08a2c', .3, .1), .42, 2.78, -.85)
  // Chimney.
  bar(trim, at(.26, 1.6, 1.25), at(.26, 2.1, 1.25), .075)
  bar(chrome, at(.26, 2.1, 1.25), at(.26, 2.66, 1.25), .04)
  bar(chrome, at(.26, 2.62, 1.25), at(.26, 2.74, 1.15), .042)
  // The bale, held from below by two arms.
  const bale = add(new CylinderGeometry(.56, .56, 1.2, 14), straw, 0, 1.36, -1.6)
  bale.rotation.z = Math.PI / 2
  for (const x of [-.36, 0, .36]) add(new TorusGeometry(.563, .012, 4, 16), twine, x, 1.36, -1.6).rotation.y = Math.PI / 2
  for (const side of sides) {
    add(new TorusGeometry(.3, .02, 4, 14), twine, side * .6, 1.36, -1.6).rotation.y = Math.PI / 2
    bar(trim, at(side * .3, .84, -1), at(side * .3, .74, -2.1), .045)
  }
  // Drawbar, where the rope is tied.
  box(trim, .16, .12, .5, 0, .66, -1.94, .02)
  add(new TorusGeometry(.07, .022, 6, 12), chrome, 0, .72, -2.2)
  return fuse(loose)
}

// A round little van with an ice cream on the roof as tall as a person.
export function icecream(shop: Workshop, colour: string) {
  const { loose, material, lamps, glass, chrome, trim, add, box, oval, bar, hull, wheel } = shop
  const paint = material(colour, .4, .1), cream = material('#fbf1dc', .5, .05), mint = material('#9ed8c4', .5, .05)
  const waffle = material('#c08a48', .85), crust = material('#9c6a32', .9), berry = material('#b8324a', .35, .05), dark = material('#54403a', .8)
  const body = new Shape()
  body.moveTo(-2.3, .42)
  body.lineTo(-1.98, .4)
  body.absarc(-1.5, .38, .47, Math.PI, 0, true)
  body.lineTo(1.03, .38)
  body.absarc(1.5, .38, .47, Math.PI, 0, true)
  body.lineTo(2.3, .42)
  body.quadraticCurveTo(2.44, .6, 2.38, .98)
  body.quadraticCurveTo(2.26, 1.2, 1.86, 1.26)
  body.lineTo(-2.36, 1.26)
  body.quadraticCurveTo(-2.42, .8, -2.3, .42)
  hull(body, paint, 1.96, .12)
  const cabin = new Shape()
  cabin.moveTo(1.84, 1.2)
  cabin.quadraticCurveTo(1.62, 2, 1.28, 2.24)
  cabin.quadraticCurveTo(1.1, 2.4, .7, 2.42)
  cabin.lineTo(-2, 2.42)
  cabin.quadraticCurveTo(-2.36, 2.4, -2.36, 2.02)
  cabin.lineTo(-2.36, 1.2)
  hull(cabin, cream, 1.86, .14)
  // Windscreen and the windows of the doors, proud of the bodywork.
  const screen = new Shape()
  screen.moveTo(1.88, 1.3)
  screen.quadraticCurveTo(1.7, 1.88, 1.44, 2.12)
  screen.lineTo(1.2, 2.12)
  screen.lineTo(1.2, 1.3)
  hull(screen, glass, 1.6, .05)
  box(trim, 1.7, .26, 4.2, 0, .46, 0, .05)
  for (const side of sides) {
    box(glass, .03, .56, .62, side * .93, 1.68, .84, .04)
    box(trim, .012, 1.3, .016, side * .985, .96, 1.24, .003)
    box(trim, .012, 1.3, .016, side * .985, .96, .42, .003)
    box(chrome, .03, .035, .16, side * .99, 1.12, .54, .01)
    bar(chrome, at(side * .9, 1.34, 1.52), at(side * 1.06, 1.46, 1.5), .014)
    box(cream, .06, .2, .14, side * 1.08, 1.5, 1.5, .03)
    for (const z of [-1.5, 1.5]) wheel(side, .82, z, .36)
    // The hatch: a dark opening, a shelf with cones and a striped awning.
    box(dark, .03, .66, 1.62, side * .925, 1.74, -.86, .02)
    box(chrome, .16, .04, 1.7, side * 1, 1.38, -.86, .01)
    for (let i = 0; i < 6; i++) {
      const strip = box(i % 2 ? cream : paint, .34, .035, .3, side * 1.02, 2.1, -1.61 + i * .3, .008)
      strip.rotation.z = side * -.62
      oval(i % 2 ? cream : paint, .03, .07, .148, side * 1.155, 1.985, -1.61 + i * .3)
    }
    for (const [k, skin] of [cream, berry, mint].entries()) {
      add(new CylinderGeometry(.045, .012, .15, 7), waffle, side * 1, 1.47, -.36 - k * .22)
      oval(skin, .055, .055, .055, side * 1, 1.57, -.36 - k * .22)
    }
    // Sprinkles along the skirt.
    for (let i = 0; i < 9; i++) {
      const dot = box([mint, cream, berry][i % 3]!, .014, .035, .12, side * .985, .92 + .1 * Math.sin(i * 2.7), .3 - i * .27, .006)
      dot.rotation.x = i * 1.9
    }
    oval(lamps.front, .14, .14, .06, side * .66, .86, 2.36)
    add(new TorusGeometry(.14, .022, 6, 18), chrome, side * .66, .86, 2.39)
    box(lamps.rear, .13, .24, .05, side * .8, .92, -2.38, .025)
  }
  oval(chrome, .22, .1, .04, 0, .84, 2.4)
  box(chrome, 1.9, .14, .12, 0, .48, 2.36, .06)
  box(chrome, 1.9, .14, .12, 0, .48, -2.36, .06)
  box(glass, 1.1, .5, .03, 0, 1.78, -2.36, .05)
  box(material('#eef0ea', .5), .34, .1, .012, .45, .68, -2.42, .004)
  box(trim, .14, .3, .07, 0, .66, -2.38, .02)
  add(new TorusGeometry(.07, .02, 6, 12), chrome, 0, .74, -2.42)
  // What everybody looks at: a cone, three scoops and a cherry, leaning back a little.
  const lean = .16, z = -.55, up = (h: number) => at(0, 2.36 + h * Math.cos(lean), z - h * Math.sin(lean))
  add(new CylinderGeometry(.5, .5, .09, 14), chrome, 0, 2.44, z)
  const cone = add(new CylinderGeometry(.46, .1, 1.05, 12), waffle)
  cone.position.copy(up(.55))
  cone.rotation.x = -lean
  for (const h of [.42, .72]) {
    const band = add(new TorusGeometry(.12 + h * .33, .018, 4, 14), crust)
    band.position.copy(up(h))
    band.rotation.x = Math.PI / 2 - lean
  }
  const rim = add(new TorusGeometry(.45, .06, 6, 16), crust)
  rim.position.copy(up(1.06))
  rim.rotation.x = Math.PI / 2 - lean
  for (const [skin, x, h, dz, r] of [[paint, -.24, 1.24, .1, .36], [mint, .25, 1.24, .06, .35], [cream, 0, 1.3, -.22, .36], [berry, 0, 1.62, .02, .33]] as const) {
    const p = up(h), scoop = add(new SphereGeometry(r, 10, 7), skin, x, p.y, p.z + dz)
    scoop.rotation.y = x * 5
  }
  const top = up(1.98)
  oval(berry, .1, .1, .1, 0, top.y, top.z)
  bar(crust, top, at(.08, top.y + .24, top.z - .04), .012)
  return fuse(loose)
}

// The country bus: two colours, round corners and everybody's luggage on the roof.
export function bus(shop: Workshop, colour: string) {
  const { loose, material, lamps, glass, chrome, trim, add, box, oval, bar, hull, wheel } = shop
  const paint = material(colour, .38, .2), cream = material('#f1e6ca', .45, .08), dark = material('#54403a', .8)
  const body = new Shape()
  body.moveTo(-4.06, .48)
  body.lineTo(-3, .44)
  body.absarc(-2.4, .44, .6, Math.PI, 0, true)
  body.lineTo(1.8, .44)
  body.absarc(2.4, .44, .6, Math.PI, 0, true)
  body.lineTo(4.04, .48)
  body.quadraticCurveTo(4.22, .9, 4.16, 1.46)
  body.lineTo(-4.16, 1.46)
  body.quadraticCurveTo(-4.22, .9, -4.06, .48)
  hull(body, paint, 2.38, .16)
  const cabin = new Shape()
  cabin.moveTo(4.12, 1.4)
  cabin.quadraticCurveTo(4.1, 2.2, 3.82, 2.62)
  cabin.quadraticCurveTo(3.6, 2.92, 3.1, 2.94)
  cabin.lineTo(-3.6, 2.94)
  cabin.quadraticCurveTo(-4.1, 2.92, -4.12, 2.4)
  cabin.lineTo(-4.12, 1.4)
  hull(cabin, cream, 2.32, .2)
  const screen = new Shape()
  screen.moveTo(4.17, 1.58)
  screen.quadraticCurveTo(4.14, 2.1, 3.9, 2.46)
  screen.lineTo(3.5, 2.46)
  screen.lineTo(3.5, 1.58)
  hull(screen, glass, 1.96, .06)
  bar(cream, at(0, 1.56, 4.19), at(0, 2.46, 3.93), .035)
  box(trim, 2.1, .3, 7.6, 0, .52, 0, .05)
  for (const side of sides) {
    for (const z of [-3.4, -2.35, -1.3, -.25, .8, 1.85]) box(glass, .03, .7, .86, side * 1.155, 2.08, z, .06)
    box(chrome, .02, .05, 7.7, side * 1.19, 1.44, -.1, .008)
    box(cream, .014, .16, 5.4, side * 1.192, 1.14, -.4, .005)
    wheel(side, .98, -2.4, .47, .13)
    wheel(side, .98, 2.4, .47, .13)
    // Mirrors on long arms.
    bar(chrome, at(side * 1.04, 2.4, 3.84), at(side * 1.24, 2.3, 4.02), .016)
    box(trim, .07, .34, .18, side * 1.27, 2.08, 4, .03)
    oval(lamps.front, .16, .16, .06, side * .82, .98, 4.17)
    add(new TorusGeometry(.165, .025, 6, 18), chrome, side * .82, .98, 4.19)
    box(lamps.rear, .2, .3, .05, side * .94, 1.02, -4.18, .03)
    box(material('#e08a2c', .3, .1), .14, .1, .05, side * .94, 1.27, -4.18, .02)
  }
  // The door is on the kerb side; the driver sits at a window on the other one.
  box(glass, .03, 1.62, .4, -1.16, 1.62, 2.78, .04)
  box(glass, .03, 1.62, .4, -1.16, 1.62, 3.24, .04)
  for (const z of [2.55, 3.01, 3.47]) box(trim, .03, 1.76, .03, -1.185, 1.6, z, .006)
  box(glass, .03, .7, .66, 1.155, 2.08, 3, .06)
  // Where it goes, a wide grille and two bumpers.
  box(trim, 1.36, .27, .1, 0, 2.68, 3.82, .03).rotation.x = -.5
  box(cream, 1.2, .16, .02, 0, 2.7, 3.885, .008).rotation.x = -.5
  for (const [k, y] of [.8, .92, 1.04, 1.16].entries()) box(chrome, 1.04 - k * .1, .035, .04, 0, y, 4.19, .01)
  box(chrome, 2.36, .17, .16, 0, .52, 4.13, .07)
  box(chrome, 2.36, .17, .16, 0, .52, -4.13, .07)
  box(glass, 1.6, .62, .03, 0, 2.12, -4.12, .07)
  box(material('#eef0ea', .5), .4, .13, .012, 0, .78, -4.2, .004)
  // Roof rack: rails, trunks, a rolled blanket, a basket and somebody's hens.
  for (const side of sides) {
    bar(chrome, at(side * .84, 3.14, -3.2), at(side * .84, 3.14, 1.6), .022)
    for (const z of [-3.2, -1.6, 0, 1.6]) bar(chrome, at(side * .84, 2.9, z), at(side * .84, 3.14, z), .02)
    bar(trim, at(side * .16 + .72, .8, -4.2), at(side * .16 + .72, 2.95, -4.16), .018)
  }
  for (let y = 1; y < 2.9; y += .3) bar(trim, at(.56, y, -4.2), at(.88, y, -4.2), .014)
  for (const z of [-3.2, 1.6]) bar(chrome, at(-.84, 3.14, z), at(.84, 3.14, z), .022)
  for (const [skin, w, h, d, x, z, turn] of [
    [material('#8a4f35', .8), 1.02, .36, .7, -.22, -2.72, .06], [material('#3f6b57', .8), .84, .3, .56, .3, -1.86, -.1], [material('#b98a56', .85), .6, .5, .6, -.42, -1.72, .2],
    [material('#7a3a44', .8), .92, .32, .62, .2, -.16, .1], [material('#c9a878', .9), .7, .42, .74, -.34, .96, -.08],
  ] as const) {
    box(skin, w, h, d, x, 2.96 + h / 2, z, .04).rotation.y = turn
    box(dark, w + .015, h * .16, d * .2, x, 2.96 + h * .62, z, .01).rotation.y = turn
  }
  const roll = add(new CylinderGeometry(.17, .17, 1.2, 10), material('#c96f5a', .9), .18, 3.12, -1.06)
  roll.rotation.z = Math.PI / 2
  for (const x of [-.18, .54]) add(new TorusGeometry(.172, .02, 5, 12), dark, x, 3.12, -1.06).rotation.y = Math.PI / 2
  return fuse(loose)
}

// The fruit lorry: a round nose in front of a box as tall as a house door and a half, with plums on it.
export function truck(shop: Workshop, colour: string) {
  const { loose, material, lamps, glass, chrome, trim, add, box, oval, bar, hull, wheel } = shop
  const paint = material(colour, .4, .15), pale = material('#e8e1cf', .6, .05), seam = material('#cfc6b1', .65, .05)
  const plum = material('#5a3f78', .4, .05), leaf = material('#5d8f52', .7), sky = material('#a9cbc6', .6)
  box(trim, 1, .26, 8.76, 0, .82, 0, .04)
  const nose = new Shape()
  nose.moveTo(3.1, .8)
  nose.lineTo(4.3, .8)
  nose.quadraticCurveTo(4.5, 1.12, 4.42, 1.46)
  nose.quadraticCurveTo(4.28, 1.76, 3.8, 1.82)
  nose.lineTo(3.1, 1.9)
  hull(nose, paint, 1.56, .22)
  const cab = new Shape()
  cab.moveTo(2, .7)
  cab.lineTo(3.36, .7)
  cab.lineTo(3.4, 1.86)
  cab.lineTo(1.98, 1.86)
  hull(cab, paint, 2.2, .1)
  const panes = new Shape()
  panes.moveTo(3.36, 1.8)
  panes.quadraticCurveTo(3.24, 2.36, 3.04, 2.52)
  panes.lineTo(2.1, 2.52)
  panes.quadraticCurveTo(1.98, 2.3, 2, 1.8)
  hull(panes, glass, 2.04, .09)
  const roof = new Shape()
  roof.moveTo(3.16, 2.46)
  roof.quadraticCurveTo(3, 2.72, 2.5, 2.76)
  roof.quadraticCurveTo(2, 2.74, 1.96, 2.46)
  hull(roof, paint, 2.2, .12)
  // A shield over the cab that leads the wind up to the top of the box.
  const shield = new Shape()
  shield.moveTo(2.9, 2.7)
  shield.quadraticCurveTo(2.5, 3.3, 1.94, 3.5)
  shield.lineTo(1.94, 2.7)
  hull(shield, pale, 1.7, .16)
  // The box, with ribs along it and a painted skirt.
  box(pale, 2.42, 2.52, 6.14, 0, 2.36, -1.34, .05)
  box(paint, 2.47, .3, 6.16, 0, 1.2, -1.34, .03)
  box(paint, 2.47, .09, 6.18, 0, 3.6, -1.34, .03)
  for (const side of sides) {
    for (let k = 0; k < 9; k++) if (k < 3 || k > 5) box(seam, .025, 2.2, .06, side * 1.215, 2.44, 1.4 - k * .69, .008)
    // Two plums and a leaf on a round field.
    add(new CylinderGeometry(.86, .86, .03, 22), sky, side * 1.215, 2.42, -1.36).rotation.z = Math.PI / 2
    for (const [z, y, r] of [[-.3, -.14, .4], [.32, -.22, .34]] as const) oval(plum, .05, r, r * .94, side * 1.225, 2.42 + y, -1.36 + z)
    oval(leaf, .05, .13, .32, side * 1.235, 2.96, -1.2)
    bar(trim, at(side * 1.26, 2.62, -1.66), at(side * 1.26, 2.96, -1.44), .022)
    const guard = new Shape()
    guard.moveTo(2.3, .6)
    guard.quadraticCurveTo(2.34, 1.24, 3.05, 1.26)
    guard.quadraticCurveTo(3.76, 1.24, 3.8, .6)
    guard.lineTo(3.58, .6)
    guard.absarc(3.05, .6, .55, 0, Math.PI, false)
    hull(guard, paint, .42, .1, side * .96)
    wheel(side, .98, 3.05, .5, .14)
    for (const z of [-2.3, -3.36]) {
      wheel(side, 1.02, z, .5, .14)
      wheel(side, .72, z, .5, .14)
    }
    box(trim, .04, .5, .5, side * .9, .62, -4.02, .01)
    // Tank, steps, mirrors and door.
    const tank = add(new CylinderGeometry(.27, .27, 1.1, 12), chrome, side * .8, .74, .6)
    tank.rotation.x = Math.PI / 2
    box(trim, .3, .06, .8, side * .98, .58, 2.0, .02)
    box(trim, .012, 1.02, .016, side * 1.104, 1.32, 2.14, .003)
    box(chrome, .03, .035, .18, side * 1.11, 1.6, 2.32, .01)
    bar(paint, at(side * 1.02, 1.84, 2.12), at(side * 1.02, 2.5, 2.16), .06)
    bar(chrome, at(side * 1.04, 2.3, 3.14), at(side * 1.26, 2.3, 3.24), .016)
    box(trim, .07, .42, .2, side * 1.29, 2.1, 3.24, .03)
    oval(lamps.front, .15, .15, .06, side * .9, 1.1, 3.86)
    add(new TorusGeometry(.155, .025, 6, 18), chrome, side * .9, 1.1, 3.88)
    box(lamps.rear, .34, .14, .05, side * .92, .98, -4.44, .02)
    box(lamps.rear, .14, .07, .04, side * .98, 3.5, -4.42, .01)
    // Doors at the back: hinges, two rods each and their handles.
    for (const x of [.3, .74]) {
      bar(chrome, at(side * x, 1.36, -4.45), at(side * x, 3.5, -4.45), .024)
      box(chrome, .05, .05, .26, side * x, 1.86, -4.46, .012).rotation.y = Math.PI / 2
    }
    for (const y of [1.6, 2.4, 3.2]) box(chrome, .2, .08, .04, side * 1.08, y, -4.43, .01)
  }
  box(trim, .025, 2.26, .03, 0, 2.44, -4.415, .004)
  // The plums again, for whoever rides behind.
  const field = add(new CylinderGeometry(.62, .62, .03, 22), sky, 0, 2.5, -4.42)
  field.rotation.x = Math.PI / 2
  for (const [x, y, r] of [[-.2, -.1, .29], [.23, -.16, .25]] as const) oval(plum, r * .94, r, .05, x, 2.5 + y, -4.43)
  const blade = new Shape()
  blade.moveTo(0, 0)
  blade.quadraticCurveTo(.14, .2, .44, .16)
  blade.quadraticCurveTo(.3, -.04, 0, 0)
  add(new ExtrudeGeometry(blade, { depth: .02, bevelEnabled: false, curveSegments: 4 }), leaf, -.02, 2.72, -4.47)
  bar(trim, at(-.18, 2.64, -4.46), at(.02, 2.9, -4.46), .018)
  for (let k = -2; k <= 2; k++) box(chrome, .09, .56 - Math.abs(k) * .04, .05, k * .17, 1.24, 4.45 - Math.abs(k) * .02, .015)
  box(chrome, 2.3, .2, .14, 0, .72, 4.4, .06)
  box(trim, 2.36, .16, .12, 0, .72, -4.4, .03)
  box(material('#eef0ea', .5), .44, .13, .012, .3, .72, -4.47, .004)
  // The exhaust goes up behind the cab.
  bar(chrome, at(-1.02, 1, 1.86), at(-1.02, 3.3, 1.86), .06)
  bar(chrome, at(-1.02, 3.26, 1.86), at(-1.02, 3.42, 1.76), .062)
  return fuse(loose)
}

// Yellow city taxi: classic saloon body, black-and-white checkered side stripes and illuminated roof sign.
export function taxi(shop: Workshop, colour: string) {
  const { loose, material, lamps, glass, chrome, trim, add, box, oval, bar, hull, wheel } = shop
  const paint = material(colour, .32, .22), ivory = material('#f7f2e4', .5, .05), dark = material('#1f2326', .65, .05)
  const body = new Shape()
  body.moveTo(-2.06, .36)
  body.lineTo(-1.76, .34)
  body.absarc(-1.3, .34, .46, Math.PI, 0, true)
  body.lineTo(.84, .34)
  body.absarc(1.3, .34, .46, Math.PI, 0, true)
  body.lineTo(1.98, .36)
  body.quadraticCurveTo(2.14, .38, 2.12, .66)
  body.quadraticCurveTo(2.1, .84, 1.86, .87)
  body.quadraticCurveTo(1.3, .95, .9, .99)
  body.lineTo(-1.5, 1.02)
  body.quadraticCurveTo(-2.04, 1.01, -2.1, .84)
  body.quadraticCurveTo(-2.18, .48, -2.06, .36)
  hull(body, paint, 1.78, .13)

  const cabin = new Shape()
  cabin.moveTo(.92, .96)
  cabin.quadraticCurveTo(.55, 1.4, .3, 1.47)
  cabin.quadraticCurveTo(-.3, 1.54, -.9, 1.46)
  cabin.quadraticCurveTo(-1.2, 1.36, -1.55, .98)
  cabin.lineTo(.92, .96)
  hull(cabin, glass, 1.56, .08)
  const roof = new Shape()
  roof.moveTo(.36, 1.43)
  roof.quadraticCurveTo(.3, 1.5, .18, 1.505)
  roof.quadraticCurveTo(-.3, 1.57, -.92, 1.48)
  roof.lineTo(-1.04, 1.42)
  roof.quadraticCurveTo(-.3, 1.49, .36, 1.43)
  hull(roof, paint, 1.6, .03)

  // Glowing rooftop TAXI sign box (shares front lamp emissive so it lights up at dusk & night).
  box(dark, .64, .055, .24, 0, 1.555, -.18, .015)
  box(lamps.front, .56, .145, .18, 0, 1.64, -.18, .025)
  for (const s of sides) box(dark, .055, .14, .19, s * .29, 1.64, -.18, .012)
  box(dark, .34, .032, .195, 0, 1.64, -.18, .006)

  // Underside, doors, checkered stripes, mirrors, wheels and lights.
  box(trim, 1.5, .28, 3.9, 0, .46, 0, .05)
  for (const side of sides) {
    const edge = side * .775
    bar(paint, at(edge, .98, .91), at(edge, 1.43, .37), .03)
    bar(paint, at(side * .785, 1, -.3), at(side * .775, 1.47, -.32), .034)
    bar(paint, at(edge, 1, -1.5), at(edge, 1.41, -.98), .055)
    bar(chrome, at(side * .8, .995, .92), at(side * .8, 1.02, -1.52), .014)
    for (const z of [.86, -.3, -.98]) box(trim, .008, .54, .014, side * .891, .72, z, .003)
    for (const z of [.02, -.72]) box(chrome, .022, .032, .15, side * .9, .87, z, .01)
    // Two-row black-and-white checkered taxi band along the doors.
    for (let k = 0; k < 10; k++) {
      const z = .72 - k * .16
      box(k % 2 ? ivory : dark, .016, .058, .155, side * .893, .69, z, .004)
      box(k % 2 ? dark : ivory, .016, .058, .155, side * .893, .63, z, .004)
    }
    bar(trim, at(side * .84, 1.02, .78), at(side * .97, 1.07, .74), .02)
    box(dark, .09, .12, .18, side * 1.0, 1.09, .73, .04)

    for (const z of [-1.3, 1.3]) wheel(side, .8, z, .355)

    oval(lamps.front, .15, .1, .05, side * .6, .69, 2.105)
    add(new TorusGeometry(.125, .018, 8, 24), chrome, side * .6, .69, 2.125).scale.set(1.2, .82, 1)
    box(lamps.rear, .3, .15, .05, side * .6, .77, -2.125, .025)
    box(material('#e08a2c', .3, .1), .09, .06, .03, side * .72, .57, 2.12, .012)
  }
  box(dark, .66, .18, .04, 0, .66, 2.12, .02)
  for (const y of [.61, .66, .71]) box(chrome, .62, .014, .02, 0, y, 2.145, .005)
  box(dark, 1.82, .13, .16, 0, .46, 2.09, .06)
  box(dark, 1.82, .13, .16, 0, .47, -2.09, .06)
  for (const z of [2.18, -2.18]) box(material('#f2be26', .5), .34, .1, .012, 0, .48, z, .004)
  return fuse(loose)
}
