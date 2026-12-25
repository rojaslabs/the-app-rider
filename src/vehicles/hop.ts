// Values to tune while playing.
export const hopping = {
  low: .42, high: .6, // metres the front wheel would rise from flat ground, with a tap and fully gathered
  gather: .4, // seconds to gather everything
  pace: 1, // m/s from which the bicycle can leave the ground
  steer: .3, // share of the steering left in the air
  hard: 3.4, // m/s of a landing that counts as 1
}
const gravity = 9.81

// Gathers while the rider crouches and tells how fast to leave the ground when it is let go.
export function createHop() {
  let held = 0, crouch = 0
  return {
    get crouch() { return crouch },
    // `free` is false when there is nothing to push against, or both hands are busy.
    step(dt: number, { down, up, free }: { down: boolean, up: boolean, free: boolean }, share = 1) {
      const charge = Math.min(1, held / hopping.gather), leaves = up && free
      held = down && free ? held + dt : 0
      const goal = held ? .35 + .65 * Math.min(1, held / hopping.gather) : 0
      crouch += (goal - crouch) * (1 - Math.exp(-(goal ? 13 : 20) * dt))
      if (crouch < .01) crouch = 0
      return leaves ? share * Math.sqrt(2 * gravity * (hopping.low + (hopping.high - hopping.low) * charge)) : 0
    },
  }
}
