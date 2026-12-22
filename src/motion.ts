export function movement(keys: ReadonlySet<string>, seconds: number) {
  const pressed = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
  const x = pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft')
  const z = pressed('KeyS', 'ArrowDown') - pressed('KeyW', 'ArrowUp')
  const scale = 4 * Math.min(.05, Math.max(0, seconds)) / (Math.hypot(x, z) || 1)
  return { x: x * scale, z: z * scale }
}
