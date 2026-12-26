import { gabled, pane } from '../carpentry'
import { resting } from '../palette'
import type { Site } from '../sites'
import { barrel, bench, canoe, cream, glass, iron, lamp, plank, quarter, stone, table, timber } from './parts'
import { sketchHouse } from './port'

// Seven themed destination zones across the map: Red Canyon, Thermal Volcano, Botanical Garden,
// Mountain Bike Park, Old Lighthouse Ruins, Tulip Windmills & Old Railway Station + Tunnel.
export const zones7Lights = [
  { x: -282, up: 3.4, z: 420 },
  { x: -183, up: 3.4, z: 860 }, { x: -198, up: 6.2, z: 875 },
  { x: 462, up: 3.4, z: 464 }, { x: 468, up: 3.2, z: 468 },
  { x: 464, up: 5.2, z: 248 },
  { x: -344, up: 6.4, z: -22 },
  { x: 196, up: 3.6, z: 822 },
  { x: 280, up: 3.4, z: 896 }, { x: 314, up: 4.1, z: 902 },
]

export const zones7Stops: readonly Site[] = [
  // 1. Pueblo del Cañón / Acantilado Rojo (-280, 425)
  {
    x: -280, z: 425, room: 16,
    bodies: [
      { x: -273, z: 414, w: 3.8, d: 3.2, r: .4, solid: true },
      { x: -273, z: 436, w: 3.8, d: 3.2, r: .4, solid: true },
      { x: -284, z: 415, w: 2.5, d: 2.2, r: .3, solid: true },
      { x: -284, z: 435, w: 2.5, d: 2.2, r: .3, solid: true },
      { x: -276, z: 425, w: 0, d: 0, r: 2.1 }, // oasis palm cluster
    ],
    near(brush) {
      const red = '#b85038', rust = '#9e3e2a', ochre = '#d67d4c', adobe = '#df9a6c', teal = '#2e8788'
      // Two towering terraced red sandstone mesas flanking the canyon oasis, joined by an overhead timber bridge.
      const canyon = brush(-273, 425)
      for (const sz of [-11, 11]) {
        canyon('box', rust, 0, 2.2, sz, 7.6, 4.6, 6.4)
        canyon('box', red, .3, 5.2, sz, 6.4, 2.8, 5.4)
        canyon('box', ochre, -.2, 7.2, sz, 5.2, 1.6, 4.4)
        canyon('pole', timber, 0, 8.6, sz - Math.sign(sz) * 2.1, .16, 2.2, .16)
      }
      // Suspension footbridge spanning between the two high red mesas (anchored to the mesa towers).
      for (let i = 0; i < 16; i++) {
        const z = -8.4 + i * 1.12, sag = .9 * Math.sin(i / 15 * Math.PI)
        canyon('box', i % 2 ? plank : timber, 0, 7.9 - sag, z, 2.1, .1, .92)
        for (const sx of [-1.02, 1.02]) canyon('pole', '#cbb082', sx, 8.5 - sag, z, .04, 1.1, .04)
      }
      // Two sun-baked adobe village houses with exposed roof beams, turquoise doors & saguaro cacti.
      for (const [hx, hz, yaw] of [[-284, 415, 0], [-284, 435, Math.PI]] as const) {
        const house = brush(hx, hz, yaw)
        house('box', adobe, 0, 1.8, 0, 4.8, 3.6, 4.2)
        house('box', ochre, 0, 3.65, 0, 5.1, .28, 4.5)
        for (let k = -2; k <= 2; k++) house('pole', timber, k * .9, 3.25, 0, .09, 4.9, .09, 0, quarter)
        house('box', teal, 0, 1.1, 2.14, 1.15, 2.2, .1)
        house('box', teal, -1.5, 2.1, 2.14, .85, .85, .1)
        house('box', teal, 1.5, 2.1, 2.14, .85, .85, .1)
        house('glow', '#ffd98c', 0, 2.55, 2.24, .22, .28, .22)
      }
      // Desert oasis pool with palm trees, reeds & saguaro cacti.
      const oasis = resting(brush, -276, 425)
      oasis('pole', ochre, 0, .06, 0, 3.6, .16, 3.2)
      oasis('pole', '#35b4c4', 0, .14, 0, 3.0, .08, 2.6)
      for (const [px, pz, h] of [[-1.6, -1.2, 5.2], [1.7, 1.1, 4.6]] as const) {
        oasis('pole', '#7a5638', px, h / 2, pz, .18, h, .18, 0, .12)
        for (let i = 0; i < 7; i++) {
          const a = i * .9
          oasis('leaf', '#5a8e43', px + Math.sin(a) * 1.15, h + .1, pz + Math.cos(a) * 1.15, .95, .1, .34, a + quarter, .3)
        }
      }
      for (const [cx, cz] of [[-290, 418], [-290, 431], [-279, 419], [-279, 431]] as const) {
        const cactus = resting(brush, cx, cz)
        cactus('pole', '#477f44', 0, 1.1, 0, .2, 2.2, .2)
        cactus('pole', '#477f44', .38, 1.35, 0, .14, .75, .14, 0, 0, .4)
        cactus('pole', '#477f44', -.36, 1.05, 0, .14, .65, .14, 0, 0, -.4)
      }
      lamp(brush(-282, 420), 3.4)
      bench(brush, -281, 429, quarter)
    },
    far(draw, ground) {
      const y = ground({ x: -273, z: 425 })
      for (const sz of [-11, 11]) draw.box(-273, y + 3.5, 425 + sz, 7.6, 7.2, 6.4, 0, '#b85038')
      draw.box(-284, y + 1.8, 415, 4.8, 3.6, 4.2, 0, '#df9a6c')
    },
  },

  // 2. Reserva de Termas y Volcán (-190, 865)
  {
    x: -190, z: 865, room: 18,
    bodies: [
      { x: -198, z: 875, w: 0, d: 0, r: 5.2, solid: true }, // volcanic basalt cone
      { x: -182, z: 854, w: 2.3, d: 1.9, r: .3, solid: true }, // wooden bathhouse hut
      { x: -180.5, z: 860, w: 0, d: 0, r: .4 },
    ],
    near(brush) {
      const basalt = '#343840', rimStone = '#4a4f58', ash = '#484b52', aqua = '#38c9c7', shallow = '#7ef3ee', lava = '#e84a18'
      // Volcanic basalt cone with a deep stone foundation, recessed glowing magma crater & ember rocks.
      // (Soft translucent rising steam wisps are animated in islandLife.ts.)
      const volc = brush(-198, 875)
      volc('cone', basalt, 0, 2.8, 0, 6.8, 8.6, 6.8)
      volc('cone', ash, 1.9, 1.4, -1.7, 3.6, 4.6, 3.6)
      volc('pole', '#222428', 0, 6.45, 0, 2.15, 1.1, 2.15)
      volc('pole', lava, 0, 6.95, 0, 1.68, .22, 1.68)
      volc('pole', '#ff9e2c', 0, 7.09, 0, 1.05, .08, 1.05)
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3
        volc('leaf', rimStone, Math.sin(a) * 1.9, 6.98, Math.cos(a) * 1.9, .48, .34, .48, i)
      }

      // Three level terraced basalt thermal pools (deep foundations prevent hillside floating; cleanly separated Y avoids z-fighting).
      for (const [px, pz, r] of [[-186.5, 859.5, 2.85], [-192.5, 865.5, 3.3], [-186.5, 871.5, 2.7]] as const) {
        const pool = brush(px, pz)
        // Deep solid dark basalt terrace walls sunk into the hillside slope.
        pool('pole', basalt, 0, -.55, 0, r + .55, 2.1, r + .55)
        // Level turquoise mineral water cleanly above the basalt base (top at +0.58 vs basalt top at +0.50).
        pool('pole', aqua, 0, .52, 0, r, .12, r)
        // Round inner warm sunlit mineral centre (top at +0.605, cleanly above aqua, zero square glow box).
        pool('pole', shallow, 0, .565, 0, r * .58, .08, r * .58)
        // Natural ring of rounded volcanic basalt rim stones encircling each hot spring.
        const rocks = 12
        for (let k = 0; k < rocks; k++) {
          const a = k * Math.PI * 2 / rocks + px
          const size = .38 + (k % 3) * .1
          pool('leaf', k % 2 ? basalt : rimStone, Math.sin(a) * (r + .18), .58 + (k % 2) * .05, Math.cos(a) * (r + .18), size, .28, size * .85, k)
        }
      }
      // Clean stepped wooden boardwalk beside the pools (clear of the lamp and bench).
      for (let i = 0; i < 11; i++) {
        resting(brush, -182.6, 859.5 + i * 1.15, 0)('box', i % 2 ? plank : timber, 0, .06, 0, 1.85, .1, .72)
      }
      // Cozy timber bathhouse / thermal refuge hut with a solid stone foundation into the slope.
      const hut = brush(-182, 854, .25)
      hut('box', basalt, 0, -.55, 0, 4.6, 1.3, 3.8)
      gabled(hut, 4.4, 2.5, 3.6, '#7a5438', '#2e5d66', cream, 1.3)
      pane(hut, 0, 1.4, 1.84, 1.6, .9, false)
      lamp(brush(-180.5, 860), 3.4)
      bench(brush, -180.4, 866.5, -quarter)
      barrel(brush(-179.8, 856), 0, .47, 0)
    },
    far(draw, ground) {
      const y = ground({ x: -198, z: 875 })
      draw.cone(-198, y + 3.2, 875, 6.8, 8.6, 0, '#343840', 8)
      draw.box(-182, ground({ x: -182, z: 854 }) + 1.5, 854, 4.4, 3, 3.6, .25, '#7a5438')
    },
  },

  // 3. Jardín Botánico y Estanque de Nenúfares (460, 468)
  {
    x: 460, z: 468, room: 16,
    bodies: [
      { x: 469, z: 468, w: 0, d: 0, r: 3.1, solid: true }, // glass botanical tea pavilion
      { x: 454, z: 460, w: 0, d: 0, r: .5 }, { x: 464, z: 460, w: 0, d: 0, r: .5 },
      { x: 454, z: 476, w: 0, d: 0, r: .5 }, { x: 464, z: 476, w: 0, d: 0, r: .5 },
      { x: 459, z: 458, w: 0, d: 0, r: .5 }, { x: 459, z: 478, w: 0, d: 0, r: .5 },
    ],
    near(brush) {
      const lacquer = '#c93a32', sakura = '#f4a4c0', blossom = '#fbd2e2', pondWater = '#39a8b0'
      // Shimmering koi & lotus pond with green lily pads, pink lotus blooms & bright orange koi fish.
      const pond = resting(brush, 459, 468)
      pond('pole', stone, 0, .06, 0, 5.2, .16, 4.8)
      pond('pole', pondWater, 0, .14, 0, 4.7, .08, 4.3)
      for (let i = 0; i < 14; i++) {
        const a = i * 2.15, r = 1.4 + (i % 4) * .8, lx = Math.sin(a) * r, lz = Math.cos(a) * r
        pond('pole', '#4c8e45', lx, .2, lz, .38, .03, .38)
        if (i % 2 === 0) pond('bud', i % 4 ? blossom : sakura, lx, .28, lz, .14, .12, .14)
        if (i % 3 === 0) pond('box', '#f07828', lx * .7, .17, lz * .7, .32, .05, .12, a)
      }
      // Iconic arched red wooden bridge spanning across the lotus pond.
      for (let i = 0; i < 13; i++) {
        const t = i / 12, x = -4.2 + t * 8.4, arch = .85 * Math.sin(t * Math.PI)
        pond('box', i % 2 ? plank : '#9a7048', x, .24 + arch, 0, .68, .08, 1.85)
        for (const sz of [-.9, .9]) {
          pond('pole', lacquer, x, .68 + arch, sz, .06, .88, .06)
          pond('box', lacquer, x, 1.12 + arch, sz, .74, .08, .08)
        }
      }
      // Six blooming pink sakura cherry trees with fallen pink petals around their trunks.
      for (const [tx, tz, h] of [[454, 460, 6.4], [464, 460, 7.1], [454, 476, 6.8], [464, 476, 6.2], [459, 458, 7.4], [459, 478, 6.6]] as const) {
        const tree = brush(tx, tz, tx + tz)
        tree('pole', '#5e4234', 0, h * .34, 0, .2, h * .7, .2)
        tree('aspen', sakura, 0, h * .74, 0, h * .34, h * .38, h * .34)
        tree('leaf', blossom, h * .18, h * .64, .3, h * .24, h * .24, h * .24)
        tree('leaf', sakura, -h * .16, h * .68, -.2, h * .22, h * .22, h * .22)
        for (let k = 0; k < 4; k++) tree('box', blossom, Math.sin(k * 1.6 + tx) * 1.4, .03, Math.cos(k * 1.6 + tx) * 1.4, .22, .02, .18, k)
      }
      // Octagonal glass-and-white botanical conservatory pavilion on the eastern edge.
      const pav = brush(469, 468)
      pav('pole', stone, 0, .18, 0, 3.2, .38, 3.2)
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4
        pav('pole', cream, Math.sin(a) * 2.8, 1.8, Math.cos(a) * 2.8, .1, 3.1, .1)
        if (i !== 6) pav('pane', '#d0ecea', Math.sin(a + .39) * 2.65, 1.8, Math.cos(a + .39) * 2.65, 1.9, 2.7, .04, a + .39)
      }
      pav('cone', '#387654', 0, 4.15, 0, 3.4, 1.65, 3.4)
      pav('glow', '#ffe3a3', 0, 2.9, 0, .34, .38, .34)
      // Stone Japanese garden lanterns & benches.
      for (const [lx, lz] of [[454, 465], [454, 471], [464, 464], [464, 472]] as const) {
        const toro = resting(brush, lx, lz)
        toro('pole', stone, 0, .55, 0, .18, 1.1, .18)
        toro('glow', '#ffe4a8', 0, 1.25, 0, .24, .28, .24)
        toro('cone', stone, 0, 1.56, 0, .42, .26, .42)
      }
      bench(brush, 453, 468, quarter)
      lamp(brush(462, 464), 3.4)
    },
    far(draw, ground) {
      const y = ground({ x: 460, z: 468 })
      draw.cone(469, y + 3.8, 468, 3.4, 2, 0, '#387654', 8)
      for (const [tx, tz] of [[454, 460], [464, 460], [454, 476], [464, 476]] as const) draw.box(tx, y + 4.4, tz, 3.2, 2.4, 3.2, 0, '#f4a4c0')
    },
  },

  // 4. Parque de Aventuras / Bike Park de Montaña (464, 248)
  {
    x: 464, z: 248, room: 14,
    bodies: [
      { x: 464, z: 248, w: 2.3, d: 2.3, r: .3, solid: true }, // starting drop-in tower
      { x: 455, z: 248, w: 2.2, d: 1.2, r: .25 }, // wooden jump kicker
      { x: 473, z: 248, w: 2.4, d: 1.2, r: .25 }, // wooden curved berm wall
      { x: 464, z: 258, w: 1.6, d: .6, r: .2 }, // bike rack & repair station
    ],
    near(brush) {
      const accent = '#e85b35', gold = '#f4c21f', teal = '#2e8788'
      // Tall wooden Bike Park starting tower with banner & checkered start flag.
      const tower = brush(464, 248)
      for (const sx of [-1.9, 1.9]) for (const sz of [-1.9, 1.9]) tower('pole', timber, sx, 2.6, sz, .16, 5.2, .16)
      tower('box', plank, 0, 3.2, 0, 4.2, .16, 4.2)
      tower('box', accent, 0, 4.9, 0, 4.5, .72, .24)
      for (let i = 0; i < 6; i++) tower('box', i % 2 ? cream : '#23272a', -1.8 + i * .72, 4.2, 0, .72, .35, .1)
      tower('box', plank, 0, 1.6, 3.8, 3.2, .14, 4.6, 0, -.58) // descending launch ramp
      tower('glow', '#ffe3a3', 0, 5.4, 0, .28, .28, .28)

      // Wooden tabletop jump kicker & banked wooden wall-ride berm beside the tower.
      const kicker = resting(brush, 455, 248, .2)
      kicker('box', timber, 0, .55, 0, 4.2, 1.1, 2.2)
      kicker('box', accent, 0, 1.15, 0, 4.3, .14, 2.3, 0, 0, .22)
      const berm = resting(brush, 473, 248, -.25)
      berm('box', plank, 0, .95, 0, 4.6, 1.9, .32, 0, -.42)
      berm('box', gold, 0, 1.85, .32, 4.7, .24, .18, 0, -.42)
      // Trailhead flags, repair station, bike rack & rider picnic table.
      for (const [fx, fz, col] of [[458, 240, accent], [470, 240, teal], [458, 256, gold], [470, 256, accent]] as const) {
        const pole = resting(brush, fx, fz)
        pole('pole', iron, 0, 1.6, 0, .05, 3.2, .05)
        pole('box', col, .42, 2.65, 0, .82, .65, .04)
      }
      const rack = resting(brush, 464, 258)
      rack('box', iron, 0, .05, 0, 3.2, .06, .7)
      for (let k = -2; k <= 2; k++) rack('pole', iron, k * .68, .38, 0, .035, .68, .035)
      table(brush, 464, 239, 0)
    },
    far(draw, ground) {
      const y = ground({ x: 464, z: 248 })
      draw.box(464, y + 2.6, 248, 4.2, 5.2, 4.2, 0, '#e85b35')
    },
  },

  // 5. Isla del Faro Viejo y Ruinas Hundidas (-340, -22)
  {
    x: -340, z: -22, room: 13,
    bodies: [
      { x: -344, z: -22, w: 0, d: 0, r: 2.3, solid: true }, // ruined stone lighthouse
      { x: -332, z: -21, w: 1.5, d: .7, r: .25 }, // beached sailboat wreck
      { x: -336, z: -26, w: 0, d: 0, r: .65 }, // coastal marble column
      { x: -340, z: -27, w: 0, d: 0, r: .65 },
    ],
    near(brush) {
      const oldStone = '#948e82', marble = '#e8e2d5', rust = '#8f3f2c', moss = '#4c7a4e'
      // Weathered old ruined lighthouse overlooking the western lake.
      const tower = brush(-344, -22)
      tower('pole', oldStone, 0, 1.8, 0, 2.25, 3.8, 2.25)
      tower('pole', '#a39d90', 0, 4.4, 0, 1.85, 2.4, 1.85)
      tower('pole', oldStone, 0, 6.2, 0, 1.55, 1.4, 1.55)
      tower('pole', rust, 0, 7.1, 0, 1.75, .28, 1.75)
      tower('pane', glass, 0, 7.75, 0, 1.2, 1.1, 1.2)
      tower('glow', '#ffe3a3', 0, 7.75, 0, .65, .75, .65)
      tower('cone', rust, 0, 8.75, 0, 1.5, 1.1, 1.5)
      tower('leaf', moss, 1.6, 1.2, 1.2, .75, .6, .7, 1)
      tower('box', '#4a3526', 0, 1.0, 2.15, 1.0, 2.0, .16)

      // Half-sunken ancient marble columns & broken stone pediment right along the turquoise water's edge.
      for (const [cx, cz, h] of [[-336, -26, 3.2], [-340, -27, 4.1], [-334, -29, 2.4], [-346, -28, 2.9]] as const) {
        const col = brush(cx, cz)
        col('box', marble, 0, .2, 0, .95, .42, .95)
        col('pole', marble, 0, h / 2 + .2, 0, .36, h, .36)
        col('box', marble, 0, h + .25, 0, .82, .22, .82)
      }
      // Leaning beached sailboat hull & driftwood bonfire on the golden cape sand.
      const hull = resting(brush, -332, -21, .6)
      hull('box', '#7a5234', 0, .48, 0, 3.2, .9, 1.45, 0, 0, .28)
      hull('pole', timber, .2, 1.9, 0, .07, 3.2, .07, 0, 0, .36)
      hull('box', cream, .55, 2.1, .08, 1.3, 1.6, .04, 0, 0, .36)
      canoe(resting(brush, -337, -23.5, -.4), '#2e8788')
      bench(brush, -340, -21, Math.PI)
    },
    far(draw, ground) {
      const y = ground({ x: -344, z: -22 })
      draw.box(-344, y + 3.6, -22, 3.4, 7.4, 3.4, 0, '#948e82')
      draw.cone(-344, y + 8.4, -22, 1.6, 1.4, 0, '#8f3f2c', 8)
    },
  },

  // 6. Campos de Molinos y Tulipanes (196, 824)
  {
    x: 196, z: 824, room: 18,
    bodies: [
      { x: 190, z: 814, w: 0, d: 0, r: 2.3, solid: true },
      { x: 184, z: 828, w: 0, d: 0, r: 2.3, solid: true },
      { x: 196, z: 838, w: 0, d: 0, r: 2.3, solid: true },
    ],
    near(brush) {
      const brick = '#b8503c', canalBlue = '#3daab8'
      // Three charming Dutch-style windmills with angled sails overlooking the tulip stripes.
      for (const [mx, mz, bodyCol, yaw] of [[190, 814, '#2f6b54', .4], [184, 828, '#c9493b', .7], [196, 838, '#3f628a', .2]] as const) {
        const mill = brush(mx, mz, yaw)
        mill('pole', stone, 0, 1.1, 0, 2.25, 2.4, 2.25)
        mill('cone', bodyCol, 0, 4.2, 0, 2.05, 5.2, 2.05)
        mill('cone', '#47362b', 0, 6.8, 0, 1.3, 1.4, 1.3)
        mill('box', cream, 0, 1.0, 2.15, .95, 1.9, .14)
        // Crossed timber-and-canvas windmill sails facing the tulip fields.
        mill('pole', timber, 0, 5.6, 1.55, .14, .85, .14, 0, quarter)
        for (const angle of [0, quarter]) {
          mill('box', timber, 0, 5.6, 1.95, .16, 6.4, .1, 0, 0, angle + .35)
          mill('box', cream, .36 * Math.cos(angle + .35), 5.6 + .36 * Math.sin(angle + .35), 1.92, .56, 5.4, .03, 0, 0, angle + .35)
        }
      }
      // Straight turquoise garden canal crossed by an arched red-brick bridge.
      const canal = resting(brush, 202, 824)
      canal('box', stone, 0, .06, 0, 3.6, .16, 26)
      canal('box', canalBlue, 0, .14, 0, 3.0, .08, 25.4)
      for (let i = 0; i < 9; i++) {
        const t = i / 8, x = -2.4 + t * 4.8, h = .65 * Math.sin(t * Math.PI)
        canal('box', brick, x, .22 + h, 0, .62, .12, 2.4)
        for (const sz of [-1.1, 1.1]) canal('box', brick, x, .62 + h, sz, .66, .52, .18)
      }
      // Six long vibrant stripes of blooming tulips in rainbow rows.
      const rows = ['#e8443a', '#f4c634', '#9c5ad2', '#f490b6', '#f27828', '#faf5e8'] as const
      rows.forEach((col, r) => {
        const rx = 194.5 + r * 1.15
        for (let k = 0; k < 14; k++) {
          const rz = 816 + k * 1.15
          const fl = resting(brush, rx, rz, r + k)
          fl('tuft', '#4f8a42', 0, .18, 0, .16, .34, .16)
          fl('bud', col, 0, .4, 0, .2, .22, .2)
        }
      })
      lamp(brush(196, 822), 3.6)
      bench(brush, 205, 824, -quarter)
    },
    far(draw, ground) {
      for (const [mx, mz, col] of [[190, 814, '#2f6b54'], [184, 828, '#c9493b'], [196, 838, '#3f628a']] as const) {
        draw.cone(mx, ground({ x: mx, z: mz }) + 3.6, mz, 2.1, 6.8, 0, col, 8)
      }
    },
  },

  // 7. Estación de Tren Antigua y Túnel Iluminado (296, 902)
  {
    x: 296, z: 902, room: 18,
    bodies: [
      { x: 280, z: 894, w: 4.4, d: 2.6, r: .3, solid: true }, // brick station building
      { x: 270, z: 910, w: 4.8, d: 1.5, r: .25, solid: true }, // vintage crimson train car
      { x: 286, z: 910, w: 4.8, d: 1.5, r: .25, solid: true }, // vintage teal train car
      // Left & right tunnel stone walls flanking the open 4.4 m ride-through centre along z = 902.
      { x: 314, z: 899.0, w: 9.2, d: .55, r: .2, long: true, solid: true },
      { x: 314, z: 905.0, w: 9.2, d: .55, r: .2, long: true, solid: true },
    ],
    near(brush) {
      const brick = '#a84b3a', slate = '#3a4650', gold = '#e5b84c', moss = '#4f7f46'
      // Old brick railway station building with canopy, platform clock & brass station bell.
      const st = brush(280, 894)
      gabled(st, 8.6, 3.2, 4.8, brick, slate, cream, 1.8)
      st('box', cream, 0, .15, 3.4, 12.2, .32, 2.6) // stone passenger platform
      st('box', slate, 0, 3.1, 3.4, 12.0, .14, 2.8, 0, .15) // cantilevered platform awning
      for (const sx of [-5.2, -1.8, 1.8, 5.2]) st('pole', iron, sx, 1.6, 4.4, .09, 3.0, .09)
      for (const sx of [-2.8, 0, 2.8]) pane(st, sx, 1.8, 2.44, 1.3, 1.2, false)
      st('pole', cream, 0, 3.85, 2.52, .68, .12, .68, 0, quarter) // station clock face
      st('cone', gold, 3.6, 2.45, 2.6, .22, .3, .22) // brass station bell
      st('glow', '#ffd98c', -3.6, 2.65, 2.6, .24, .28, .24)

      // Two vintage colourful train carriages converted into trackside cafés.
      for (const [cx, bodyCol, trimCol] of [[270, '#b83c34', cream], [286, '#2b6f78', gold]] as const) {
        const car = brush(cx, 910)
        car('box', iron, 0, .42, 0, 9.2, .32, 2.4)
        for (const wx of [-3.4, -2.2, 2.2, 3.4]) for (const wz of [-1.05, 1.05]) car('pole', '#262b30', wx, .34, wz, .34, .12, .34, 0, quarter)
        car('box', bodyCol, 0, 1.75, 0, 9.4, 2.1, 2.65)
        car('box', trimCol, 0, 1.35, 0, 9.48, .22, 2.7)
        car('box', slate, 0, 2.95, 0, 9.6, .35, 2.75)
        for (let k = -3; k <= 3; k++) {
          car('pane', glass, k * 1.15, 2.02, -1.34, .78, .82, .05)
          car('pane', glass, k * 1.15, 2.02, 1.34, .78, .82, .05)
        }
        car('glow', '#ffe3a3', 0, 2.0, -1.2, 6.2, .55, .1)
      }

      // Old railway sleepers & iron rails running flush along the trail straight into the tunnel.
      for (let x = 266; x <= 332; x += 1.35) {
        const tie = resting(brush, x, 902)
        tie('box', '#5c422c', 0, -.01, 0, .26, .1, 2.2)
        for (const sz of [-.72, .72]) tie('box', '#6e767d', 0, .05, sz, 1.38, .05, .07)
      }

      // 18-metre illuminated stone railway tunnel straddling the trail (wide 4.4 m open centre to ride through!).
      const tunnel = brush(314, 902)
      for (const sz of [-2.85, 2.85]) {
        tunnel('box', stone, 0, 2.1, sz, 18.2, 4.2, .95)
        tunnel('box', '#6e6a62', 0, 3.9, sz * .85, 18.2, .9, 1.2)
      }
      tunnel('box', '#59554e', 0, 4.6, 0, 18.4, .72, 5.2) // solid vaulted stone roof
      tunnel('box', moss, 0, 5.05, 0, 17.6, .36, 4.6) // mossy earth mound over tunnel
      // Portal stone arches & hanging glowing lanterns inside the tunnel.
      for (const sx of [-9.1, 9.1]) {
        tunnel('box', '#8c8578', sx, 4.5, 0, .55, 1.2, 6.6)
        for (const sz of [-3.1, 3.1]) tunnel('box', '#8c8578', sx, 2.3, sz, .65, 4.6, .8)
        tunnel('leaf', moss, sx, 5.25, -1.8, 1.2, .55, 1.2, sx)
        tunnel('leaf', '#5d8f44', sx, 5.2, 1.6, 1.1, .5, 1.1, sx + 2)
      }
      for (const lx of [-6, 0, 6]) {
        tunnel('pole', iron, lx, 4.05, 0, .04, .55, .04)
        tunnel('glow', '#ffdf92', lx, 3.72, 0, .32, .36, .32)
      }
      lamp(brush(280, 896), 3.4)
      bench(brush, 275, 897, 0)
      table(brush, 278, 906.8, 0)
    },
    far(draw, ground) {
      const y = ground({ x: 280, z: 894 })
      sketchHouse(draw, 280, y, 894, 8.6, 3.2, 4.8, 0, '#a84b3a', '#3a4650', 1.8)
      draw.box(314, ground({ x: 314, z: 902 }) + 2.5, 902, 18.2, 5, 6.2, 0, '#6e6a62')
    },
  },
]
