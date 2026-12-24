import { clay, still, type Joint } from './clay'

// White, so each one can be tinted. The world keeps a flock and the rack of the bicycle carries one.
export function hen() {
  const { tube, ball, pair, geometry } = clay(), coat = '#ffffff', red = '#d8432f', yellow = '#e8a23c', head: Joint = [.34, .1, 3]
  tube([[0, .4, -.24, .03, .06], [0, .37, -.19, .07, .1], [0, .3, -.1, .115, .13], [0, .27, 0, .125, .135], [0, .29, .09, .1, .115], [0, .34, .15, .06, .07]], coat, still, 9)
  for (let i = -2; i <= 2; i++) tube([[i * .016, .4, -.18, .02, .03], [i * .034, .5, -.25, .026, .045], [i * .046, .57 - Math.abs(i) * .02, -.27, .008, .012]], i % 2 ? '#d9cbb4' : '#8a7460', still, 5)
  tube([[0, .32, .08, .07, .08, 0], [0, .42, .14, .046, .05, .6], [0, .5, .165, .04, .042], [0, .56, .175, .036, .036], [0, .59, .175, .015, .015]], coat, head, 8)
  tube([[0, .535, .2, .016, .016], [0, .525, .235, .012, .01], [0, .515, .262, .003, .003]], yellow, head, 5)
  for (let i = 0; i < 3; i++) ball(0, .605 - i * .004, .2 - i * .032, .011, .026 - i * .003, .018, red, head, 5, 3)
  ball(0, .49, .215, .012, .024, .012, red, head, 5, 3)
  pair(side => {
    ball(side * .033, .55, .19, .007, .009, .009, '#1d1512', head, 5, 3)
    tube([[side * .1, .33, .06, .02, .05], [side * .128, .3, -.03, .02, .075], [side * .115, .31, -.12, .014, .05], [side * .08, .34, -.18, .004, .012]], '#e6dac4', still, 6)
    const joint: Joint = [.18, 0, side > 0 ? 1 : 2]
    tube([[side * .05, .2, 0, .034, .034, 0], [side * .05, .13, 0, .012, .012, .5], [side * .05, .015, .005, .01, .01]], yellow, joint, 5)
    for (const a of [-.5, 0, .5]) tube([[side * .05, .012, 0, .008, .008], [side * .05 + .05 * Math.sin(a), .008, .055, .004, .004]], yellow, joint, 4)
  })
  return geometry()
}
