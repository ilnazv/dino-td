import { ashLand, lavaLand } from './ashlands/land';
import { ashMapSights } from './ashlands/mapSights';
import { highlandLand } from './highlands/land';
import { mapSights } from './highlands/mapSights';
import { hollowLand } from './hollow/land';
import { hollowMapSights } from './hollow/mapSights';
import { type Country, comingFrom, jungleLand, meadowLand, theJungle } from './jungle/land';
import type { Sight } from './jungle/sights';
import { passLand } from './pass/land';
import { passMapSights } from './pass/mapSights';

/** How the map of a world's levels looks. */
interface WorldMap {
  readonly country: Country;
  /** Big things on it, which stand where they hide neither the road nor a place. */
  readonly sights?: readonly Sight[];
}

/** By the theme of the world. */
export const worldMaps: Readonly<Record<string, WorldMap>> = {
  jungle: { country: theJungle },
  river: { country: comingFrom(jungleLand, meadowLand) },
  highlands: { country: comingFrom(meadowLand, highlandLand), sights: mapSights },
  pass: { country: comingFrom(highlandLand, passLand), sights: passMapSights },
  ashlands: { country: comingFrom(passLand, lavaLand), sights: ashMapSights },
  hollow: { country: comingFrom(ashLand, hollowLand), sights: hollowMapSights },
};
