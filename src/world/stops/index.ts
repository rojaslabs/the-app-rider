import type { Site } from '../sites'
import { busLights, busPlates, busStops } from './bus'
import { nameplates as first, stops as older } from './first'
import type { Nameplate } from './parts'
import { plainLights, plainPlates, plainStops } from './plain'
import { portLights, portPlates, portStops } from './port'
import { southLights, southPlates, southStops } from './south'
import { wildLights, wildPlates, wildStops } from './wild'
import { zones7Lights, zones7Stops } from './zones7'

// Everything worth a stop in the open country. Each place draws itself twice: in full for whoever is
// there, and in a few blocks for everybody else.
export const stops: readonly Site[] = [...older, ...portStops, ...plainStops, ...wildStops, ...southStops, ...busStops, ...zones7Stops]
export const nameplates: readonly Nameplate[] = [...first, ...portPlates, ...plainPlates, ...wildPlates, ...southPlates, ...busPlates]
// Lamps that shine for real at night: `up` metres over the ground, or over `level` where there is a deck.
export const stopLights: readonly { x: number, z: number, up: number, level?: number }[] = [...portLights, ...plainLights, ...wildLights, ...southLights, ...busLights, ...zones7Lights]
