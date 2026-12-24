// Short physical feedback on a gamepad or a phone. Silent where unsupported.
export function rumble(strength: number, milliseconds: number) {
  if (strength <= 0) return
  try {
    const pad = navigator.getGamepads?.().find(Boolean)
    void pad?.vibrationActuator?.playEffect?.('dual-rumble', {
      duration: milliseconds, strongMagnitude: Math.min(1, strength), weakMagnitude: Math.min(1, strength * .6),
    }).catch(() => { /* Unsupported by this pad. */ })
    if (!pad && navigator.maxTouchPoints && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(milliseconds / 4)
  } catch {
    // Embedded hosts can disable these APIs.
  }
}
