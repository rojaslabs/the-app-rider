import { CylinderGeometry, Shape, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import type { Workshop } from './cars'
import { fuse } from './fuse'

// The special ones of the fleet, each with an outline that cannot be mistaken from sixty metres away.
// Yellow is only for what a rider can hold on to, and that is not drawn here.
const at = (x: number, y: number, z: number) => new Vector3(x, y, z)
const sides = [-1, 1] as const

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
