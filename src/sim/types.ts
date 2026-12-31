/** A position on the map grid. Tile centres sit on whole numbers. */
export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

export interface MapDef {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  /** Corner tiles of the enemy route, joined by straight horizontal or vertical runs. */
  readonly path: readonly Vec2[];
  /** Objects that no tower can be built on. */
  readonly obstacles?: readonly PlacedObstacle[];
  readonly river?: RiverDef;
  /** Stretches of the road where dinos that dig go below. Each starts and ends in the middle of the road, and none overlap. */
  readonly softGround?: readonly SoftGround[];
  /** The way of dinos that fly, across a bend of the road. It starts and ends on the road, which they follow before and after it. */
  readonly flight?: readonly Vec2[];
  readonly ledges?: LedgesDef;
  readonly geysers?: GeysersDef;
  readonly cold?: ColdDef;
  readonly lavaBeds?: readonly LavaBedDef[];
  /** On a map that has this, towers aim only at what is lit. */
  readonly dark?: DarkDef;
}

/** One hot spring in the road. */
export interface GeyserDef {
  readonly tile: Vec2;
  /** Seconds from when the first dinos of a wave start until it blows for the first time, so that two can take turns. */
  readonly firstAfterSeconds: number;
}

/** Springs that blow again and again during a wave, and throw back the dinos on them. */
export interface GeysersDef {
  readonly places: readonly GeyserDef[];
  readonly everySeconds: number;
  /** How long it bubbles, and then steams, before it blows. */
  readonly bubblesSeconds: number;
  readonly steamsSeconds: number;
  /** Tiles around its middle in which dinos are thrown back. */
  readonly radius: number;
  /** How many tiles it throws them. */
  readonly throwsBack: number;
  /** How long no geyser moves a dino that a geyser or a quake has thrown back. */
  readonly firmSeconds: number;
}

/** Cracked ground across the road that lava fills for some waves. The rules are in `eruptions.ts`. */
export interface LavaBedDef {
  /** Every tile that it covers, with those of the road. */
  readonly tiles: readonly Vec2[];
  /** Corner tiles of the way around it, which starts and ends on the road and does not touch the bed. */
  readonly sideTrack: readonly Vec2[];
}

/** Dinos go below at `from`, and come up at `to`. */
export interface SoftGround {
  readonly from: Vec2;
  readonly to: Vec2;
}

/** Ground under snow, on which towers that throw are slower. */
export interface ColdDef {
  /** How much longer they take from one shot to the next, in percent. */
  readonly longerPercent: number;
  /** How many times faster ice on a tower melts where it is warm. */
  readonly thawsTimes: number;
  /** What keeps the 8 tiles around it warm. Nothing can be built on it. */
  readonly warmth: readonly WarmthDef[];
}

export interface WarmthDef {
  readonly kind: 'fire' | 'spring';
  readonly tile: Vec2;
}

/** Rocks that lift the tower on them above the others. */
export interface LedgesDef {
  readonly tiles: readonly Vec2[];
  /** How much further a tower on one reaches, in percent. */
  readonly furtherPercent: number;
  /** How much more building there costs, in percent. Upgrades cost the same as anywhere. */
  readonly dearerPercent: number;
}

/** What gives light on a dark map. The lava of a tower does as well, as far as it reaches. */
export interface DarkDef {
  /** Tiles around every tower that its lamp lights up. Too weak to show dinos that hide. */
  readonly lamp: number;
  readonly lights: readonly LightDef[];
  /** For each wave, at which of their places the fireflies are, counted from 0 in the order of `lights`. */
  readonly firefliesAt?: readonly number[];
  /** Tiles around dinos that glow, by their ids, that they light up on their way. */
  readonly glowing?: Readonly<Record<string, number>>;
  /** For how long a place where a dino has burst stays lit, as far as the burst reached. */
  readonly burstGlowSeconds?: number;
}

/** It takes up a tile, where no tower can stand. A mushroom is asleep and dark until the player wakes it. */
export interface LightDef {
  readonly kind: 'campfire' | 'crystal' | 'lava' | 'mushroom' | 'fireflies';
  readonly at: Vec2;
  /** Tiles that it lights up around it. */
  readonly radius: number;
}

/** A river that flows through a map. It does not follow the tiles. */
export interface RiverDef {
  /** The bends of its middle, which may lie outside the map. */
  readonly line: readonly Vec2[];
  /** A second way for the water, around the other side of an island. It leaves the line and comes back to it. */
  readonly arm?: readonly Vec2[];
  /** Tiles from one bank to the other. */
  readonly width: number;
  /** The way of dinos that swim along it. It starts and ends in the middle of the road, and keeps off all tiles for towers. */
  readonly shortcut?: readonly Vec2[];
  /** Tiles that it covers beyond each bank when it is highest. */
  readonly floods?: number;
  /** Set if it is frozen. Then it washes nothing off, never rises, and dinos slide over it. */
  readonly ice?: IceDef;
}

/** What ice changes for the dinos on it, in percent of what is usual. */
export interface IceDef {
  /** How much tar slows them, also tar that still sticks to them. */
  readonly slowsPercent: number;
  /** How long they are held. */
  readonly holdsPercent: number;
  /** How far they are thrown back. */
  readonly throwsPercent: number;
  /** How long nothing throws back a dino again, anywhere on a map with ice. */
  readonly firmSeconds: number;
}

/** An object that stands on some tiles of a map and blocks building there. */
export interface ObstacleDef {
  /** Tells this object from every other, also to the renderer. */
  readonly id: string;
  readonly name: string;
  /** Tiles along x. */
  readonly width: number;
  /** Tiles along y. */
  readonly depth: number;
  /** A campfire that has burned out. Clearing it lights it, so nothing can be built there, but the ground around it is warm. */
  readonly lights?: true;
}

export interface PlacedObstacle {
  readonly def: ObstacleDef;
  /** Its tile with the lowest x and y. */
  readonly tile: Vec2;
}

/** Runs for a moment after the first hit that harms it, once in its life. Meanwhile nothing slows it, but it can be held. */
export interface Charge {
  /** How much faster it is than when it walks, in percent. */
  readonly fasterPercent: number;
  readonly seconds: number;
}

/** Stands still to call, which makes others hurry. */
export interface Call {
  /** How long it stands still. */
  readonly standsSeconds: number;
  /** Tiles around it in which other dinos hear it. */
  readonly radius: number;
  /** How much faster they walk, in percent, and for how long. */
  readonly fasterPercent: number;
  readonly seconds: number;
}

/** Calls again and again. */
export interface Honk extends Call {
  /** From the start of one to the start of the next, while it is on the map and nothing holds or stings it. */
  readonly everySeconds: number;
}

/** Stops to aim at the nearest tower, again and again. */
export interface Aims {
  /** From one to the next, while it is on the map and nothing holds or stings it. */
  readonly everySeconds: number;
  /** How long it stands still before something flies. */
  readonly aimsSeconds: number;
  /** Tiles to the furthest tower that it aims at. */
  readonly reach: number;
}

/** Breathes ice over the tower, which stops it for a while. */
export interface Freeze extends Aims {
  readonly seconds: number;
}

/** Covers the tower in mud. */
export interface Spit extends Aims {
  /** What is left of the tower's range, in percent, and for how long. */
  readonly rangePercent: number;
  readonly seconds: number;
}

/** Stops beside the nearest tower and hits it with its tail, again and again. The tower then stands still for a while. */
export interface Club {
  /** From one swing to the next at least, while it is on the map and nothing holds or stings it. */
  readonly everySeconds: number;
  /** How long it stands still for one, and when the blow lands. */
  readonly standsSeconds: number;
  readonly hitsAfterSeconds: number;
  /** Tiles to the furthest tower that it hits. */
  readonly reach: number;
  /** How long the tower does nothing. */
  readonly stopsSeconds: number;
}

/** Takes money from the player at every tower that it comes past, and loses all of it when it is defeated. */
export interface Stealing {
  /** What it takes at each tower, if the player has that much. */
  readonly money: number;
  /** Tiles from it to the middle of a tower that it comes past. */
  readonly reach: number;
}

/** Stops at the bones of dinos that fell and eats them, which makes it bigger and tougher. */
export interface Scavenging {
  /** Tiles to bones that it stops for. */
  readonly reach: number;
  /** How long it stands still for one meal. */
  readonly eatsSeconds: number;
  /** Health that a meal adds, also to what it can have at most. */
  readonly healthMore: number;
  /** How much a meal adds to its size, in percent of what it was at first. Only for show. */
  readonly biggerPercent: number;
  /** Meals until it is full. */
  readonly most: number;
  /** From when a dino falls until its bones can be eaten. */
  readonly bareAfterSeconds: number;
  /** From when a dino falls until bones that nobody eats are gone. */
  readonly lastSeconds: number;
}

/** Bursts where it is defeated. */
export interface Bursting {
  /** Tiles around it. Towers and dinos within them feel it. */
  readonly radius: number;
  /** Harm to other dinos, whatever their armor and plates. */
  readonly damage: number;
  /** Seconds that towers stop. */
  readonly stopsSeconds: number;
}

/** Gives off warmth, which heals others. Lava does not burn it, but heals it as fast. */
export interface Warming {
  /** Tiles around it. */
  readonly radius: number;
  readonly healthPerSecond: number;
}

/** Roars again and again, and the river comes over its banks. It does nothing on a map whose river cannot. */
export interface Flooding {
  /** From when it comes onto the map until its first roar. */
  readonly firstAfterSeconds: number;
  readonly everySeconds: number;
  /** How long it stands still for one. */
  readonly standsSeconds: number;
  /** From the roar until the water falls again. */
  readonly seconds: number;
}

/** Carries rocks on its back that fall off one by one. */
export interface Shedding {
  /** One falls off with each equal share of its health that it loses. */
  readonly slabs: number;
  /** What each of them is once it lies on a tile. */
  readonly leaves: ObstacleDef;
}

/** Lifts a foot again and again, and stamps. That stops all towers near it for a while. */
export interface Stomp {
  /** From when it comes onto the map until it first lifts a foot. */
  readonly firstAfterSeconds: number;
  readonly everySeconds: number;
  /** How long it stands still with its foot up, until that lands. */
  readonly raisesSeconds: number;
  /** Tiles around it in which towers stop. */
  readonly radius: number;
  readonly stopsSeconds: number;
}

/** Turns to the side of the road with more people who throw, and roars at them again and again. Their towers then stand still for a while. */
export interface Terror {
  /** From when it comes onto the map until it first may. */
  readonly firstAfterSeconds: number;
  /** From the start of one to the start of the next. It waits longer while nobody is in reach. */
  readonly everySeconds: number;
  /** How long it stands still for one, and how much of that comes before the roar, so that a player sees where it goes. */
  readonly standsSeconds: number;
  readonly warnsSeconds: number;
  /** Tiles that the roar reaches, and how wide it spreads, square to the road. */
  readonly radius: number;
  readonly spreadDegrees: number;
  /** How long the towers do nothing. */
  readonly stopsSeconds: number;
}

/** Snaps up a smaller dino near it now and then, and gets health back from that. It goes hungry if none is near. */
export interface Devouring {
  readonly firstAfterSeconds: number;
  readonly everySeconds: number;
  /** Tiles to the furthest dino that it snaps at. */
  readonly reach: number;
  /** How long it stands still for one, and when it bites. */
  readonly standsSeconds: number;
  readonly bitesAfterSeconds: number;
  /** How many times the health that its prey had left it gets back, up to all it had at first. */
  readonly healsTimes: number;
}

/** Spreads its arms again and again, and for a while towers on cold ground see less far. */
export interface Blizzard {
  /** From when it comes onto the map until its first one. */
  readonly firstAfterSeconds: number;
  readonly everySeconds: number;
  /** How long it stands still for one. */
  readonly standsSeconds: number;
  readonly seconds: number;
  /** What is left of the range of towers in the cold. */
  readonly rangePercent: number;
}

/** Drags its claws through the ground some time after each of its blizzards, and spikes of ice freeze the nearest towers. */
export interface Claws {
  /** From the beginning of a blizzard. */
  readonly afterSeconds: number;
  /** How long it stands still, and when its claws hit the ground. */
  readonly standsSeconds: number;
  readonly strikesAfterSeconds: number;
  /** Tiles to a tower, at most, and how many of them it freezes. */
  readonly reach: number;
  readonly towers: number;
  /** How fast the spikes run. */
  readonly tilesPerSecond: number;
  /** How long a tower stays frozen. */
  readonly seconds: number;
}

/** Goes below on soft ground, where nothing reaches it, unless a stone brings its tunnel down. */
export interface Digging {
  /** How long it stands still when that happens. */
  readonly stunnedSeconds: number;
}

/** Another dino that it brings. */
export interface Load {
  readonly enemy: EnemyDef;
  /** How long that one falls. It stands still meanwhile. */
  readonly fallSeconds: number;
}

/** Comes in the last wave of the last level of a map. It cannot be held or thrown back. */
export interface Boss {
  /** How much of what slows others works on it, in percent. */
  readonly slowedPercent: number;
}

/** Stops now and then to lay a pile of eggs, from which other dinos hatch unless it is smashed. */
export interface Laying {
  /** From when it comes onto the map until it lays its first pile. */
  readonly firstAfterSeconds: number;
  /** From the start of one pile to the start of the next. */
  readonly everySeconds: number;
  /** How long it stands still for one. */
  readonly standsSeconds: number;
  /** Tiles from its middle back to the pile. */
  readonly behind: number;
  /** It lays none on this many tiles at the end of the path. */
  readonly stopsBefore: number;
  readonly pileHealth: number;
  /** From when the pile is laid. */
  readonly hatchSeconds: number;
  /** From one of the young to the next. */
  readonly youngEverySeconds: number;
  /** What it does when a pile hatches. */
  readonly scream: Call;
  /** Who hatches from each pile, in order. All after the last one are like that. */
  readonly broods: readonly Brood[];
}

export type Brood = readonly { readonly enemy: EnemyDef; readonly count: number }[];

/** Pressing together into a ball with others of its kind. */
export interface Huddle {
  /** Tiles around it in which the others have to be. */
  readonly radius: number;
  /** How many it takes, with itself. */
  readonly least: number;
  /** How much less harm each takes from all but stones. */
  readonly lessHarmPercent: number;
  /** Seconds that one runs alone after a stone has hit it. */
  readonly scatteredSeconds: number;
}

export interface EnemyDef {
  /** Tells this dino from every other, also to the renderer. */
  readonly id: string;
  readonly name: string;
  /** What only it does, for the player. The rules do not use it. */
  readonly description?: string;
  /** Tiles per second. */
  readonly speed: number;
  readonly health: number;
  /** Subtracted from the damage of every hit. */
  readonly armor: number;
  /** Money paid for defeating it. */
  readonly reward: number;
  /** Lives the player loses if it escapes. */
  readonly livesLost: number;
  readonly charge?: Charge;
  readonly honk?: Honk;
  readonly spit?: Spit;
  readonly club?: Club;
  readonly steals?: Stealing;
  /** Hard to see: no tower aims at it, unless something sticks to it. */
  readonly hides?: true;
  /** Each one blocks a whole hit, however strong, and falls off. */
  readonly plates?: number;
  /** Goes under water at every ford, where nothing reaches it. */
  readonly dives?: boolean;
  /** Leaves the road where the river has a shortcut, and swims along it. */
  readonly swims?: boolean;
  readonly digs?: Digging;
  /** Is always in the air, where only what is thrown straight hits it, and takes the `flight` of the map. */
  readonly flies?: boolean;
  /** Walks except along the map's flight line, where it flies this many tiles a second. */
  readonly takesWing?: number;
  /** Its own light lets towers aim at it even in the dark. */
  readonly shines?: boolean;
  /** Drops it where the `flight` ends, unless it is defeated before. */
  readonly carries?: Load;
  readonly scavenges?: Scavenging;
  /** Tiles around it in which it takes what is thrown straight at others. */
  readonly guards?: number;
  readonly warms?: Warming;
  readonly bursts?: Bursting;
  readonly huddles?: Huddle;
  readonly freezes?: Freeze;
  readonly blizzard?: Blizzard;
  /** One beat halfway across a flight puts out the lights. When the first and last come back. */
  readonly wingbeat?: { readonly firstSeconds: number; readonly lastSeconds: number };
  readonly claws?: Claws;
  readonly boss?: Boss;
  readonly lays?: Laying;
  readonly floods?: Flooding;
  readonly sheds?: Shedding;
  readonly stomps?: Stomp;
  readonly terrifies?: Terror;
  readonly devours?: Devouring;
}

/** What towers that shoot have in common. */
interface ShootingAttack {
  readonly damage: number;
  /** Of each thrower. */
  readonly shotsPerSecond: number;
  /** Seconds the shot is in the air, whatever the distance. */
  readonly flightTime: number;
  /** How many shoot in turn, each at another target if there is one. One if left out. */
  readonly throwers?: number;
  /** Does its full damage, however much armor a dino has. */
  readonly ignoresArmor?: boolean;
}

/** Harms a dino for a while after a hit, whatever its armor. Only the strongest one works on a dino at a time. */
export interface Poison {
  readonly harmPerSecond: number;
  /** Starts again with every hit. */
  readonly seconds: number;
  /** Tiles around a dino that dies of anything while poisoned, within which others get the same poison. */
  readonly spreads?: number;
}

/** A straight way that a shot flies along, through everyone near it. */
export interface Line {
  /** How many it hits at most. */
  readonly most: number;
  /** Tiles from the tower to where it ends. */
  readonly length: number;
  /** Tiles to either side within which it hits. */
  readonly reach: number;
}

/** Shoots at one enemy, and hits it when the shot lands, wherever it is by then. */
export interface DirectAttack extends ShootingAttack {
  readonly kind: 'direct';
  /** Goes on through its target, and hits others in front of it and behind. */
  readonly line?: Line;
  /** Goes first for dinos that are not poisoned yet. */
  readonly poison?: Poison;
}

/** Insects that sting every dino near them for a while. */
export interface Swarm {
  /** Damage of a single sting. Armor is subtracted from every one. */
  readonly sting: number;
  /** Damage of all stings on one dino without armor. Swarms do not add up: the worst one stings. */
  readonly harmPerSecond: number;
  /** Tiles around its middle. */
  readonly radius: number;
  readonly seconds: number;
  /** Tiles per second that it flies after the nearest dino. It stays where it is if left out. */
  readonly chases?: number;
}

/** Lobs a shot at where an enemy is, hitting everyone near the spot when it lands. */
export interface LobbedAttack extends ShootingAttack {
  readonly kind: 'lobbed';
  /** Tiles from the landing point. */
  readonly splashRadius: number;
  /** Aims where it hits the most dinos, instead of at the one furthest along. */
  readonly atCrowds?: boolean;
  /** Tiles along the path that it throws everyone back whom it hits. */
  readonly throwsBack?: number;
  /** Left behind where it lands. */
  readonly swarm?: Swarm;
}

/** Slows every enemy in range, all the time. */
export interface SlowAttack {
  readonly kind: 'slow';
  /** Speed taken away, in whole percent. Slows do not add up: the strongest one applies. */
  readonly slowPercent: number;
  /** Tiles per second that no dino gets past, however fast it is. Those that are slower anyway do not mind. */
  readonly fastest?: number;
  /** Seconds that it still slows a dino that has left. */
  readonly lingers?: number;
  /** Harm per second to all dinos in range, whatever their armor. It does not add up: the strongest one applies. */
  readonly burns?: number;
  /** How much more it burns all of them for each other dino in range, and for each of the young in the eggs there. */
  readonly burnsMore?: number;
  /** Does not add up either: the most of each applies. */
  readonly brew?: Brew;
  /** Also holds all dinos in range again and again. */
  readonly holds?: Hold;
}

/** Makes dinos weaker while they are in range. */
export interface Brew {
  /** Armor taken away, in percent. */
  readonly armorPercent: number;
  /** How much more harm everything does to them, in percent. */
  readonly harmPercent: number;
}

/** Keeps dinos where they are for a moment. */
export interface Hold {
  readonly seconds: number;
  /** From one time to the next. A dino that was held cannot be held again before that, also not by another tower. */
  readonly everySeconds: number;
  /** Seconds from when the tower begins until the dinos are held. */
  readonly delay: number;
}

/** What a tower does to enemies. Each kind is named after what it does, so towers can share one. */
export type Attack = DirectAttack | LobbedAttack | SlowAttack;

export interface TowerDef {
  /** Tells this tower from every other, in commands and to the renderer. */
  readonly id: string;
  readonly name: string;
  /** What it is good at, in a sentence or two for the player. The rules do not use it. */
  readonly description: string;
  /** Money for building it, or for turning a tower into it if it is an upgrade. */
  readonly cost: number;
  /** Tiles from the tower's centre. */
  readonly range: number;
  readonly attack: Attack;
  /** People throw its shots by hand, so what frightens people stops it. */
  readonly byHand?: true;
  /**
   * What a built one can be turned into. Each is a tower of its own, with an id no other tower has, and can
   * have upgrades too. Choosing one leaves the others behind for good.
   */
  readonly upgrades?: readonly TowerDef[];
  /** What the interface says about the branch that this upgrade starts. */
  readonly branch?: {
    readonly name: string;
    /** Ids of dinos. */
    readonly goodAgainst: readonly string[];
  };
}

/** A run of identical enemies within a wave. */
export interface EnemyGroup {
  readonly enemy: EnemyDef;
  readonly count: number;
  /** Seconds from the start of the wave to the group's first enemy. */
  readonly start: number;
  /** Seconds between enemies. */
  readonly interval: number;
}

export type WaveDef = readonly EnemyGroup[];

/** A branch of upgrades that cannot be bought yet. */
export interface LockDef {
  /** The id of the upgrade that cannot be bought. */
  readonly upgrade: string;
  /** The name of the level to win for it. */
  readonly opensWith: string;
}

/** Everything the rules need to know to play one game. */
export interface LevelDef {
  readonly id: string;
  readonly name: string;
  readonly map: MapDef;
  /** The id of how the world around the map looks. The rules do not use it. */
  readonly theme: string;
  /** The towers that can be built, in the order of their number keys. */
  readonly towers: readonly TowerDef[];
  /** The ids of the upgrades that the level teaches. They are locked until the level opens. */
  readonly teaches?: readonly string[];
  /** The upgrades that are locked in this game. That depends on the player, so `withLocks` adds them. */
  readonly locks?: readonly LockDef[];
  /** How high the river stands in each wave, from 0 for within its banks to 1 for all that it floods. */
  readonly tides?: readonly number[];
  /** For each lava bed of the map, the wave in which it erupts, counted from 1. */
  readonly eruptions?: readonly number[];
  readonly waves: readonly WaveDef[];
  /** Money paid for getting through each wave, in order. Nothing for a wave without a number. */
  readonly waveRewards: readonly number[];
  /** Tiles that enemies walk outside the map before they reach the path's first tile. */
  readonly approach: number;
  readonly startingMoney: number;
  readonly startingLives: number;
  /** Share of a tower's cost paid back when it is sold, in whole percent. */
  readonly refundPercent: number;
  /** Seconds of game time after building a tower in which selling it pays back everything, in case it was a mistake. */
  readonly fullRefundSeconds: number;
  /** Seconds of game time after the last dino of a wave came out until the next one starts by itself. The first one waits for the player. */
  readonly waveBreakSeconds: number;
  /** Seconds of game time after a wave starts until the player is offered the next one. */
  readonly startWaitSeconds: number;
  /** Money paid for starting a wave right after the one before it. It falls evenly. */
  readonly earlyStartBonus: number;
  /** Money paid for starting a wave just before it starts by itself. */
  readonly lateStartBonus: number;
}

/** A level's place on the map where the player chooses one. */
export interface PlaceDef {
  readonly level: LevelDef;
  /** Tiles right of and above the middle of the screen, where the road reaches the place. */
  readonly at: Vec2;
  /** The bends of the road that leads here, from the place before or from home. */
  readonly via: readonly Vec2[];
}

/** How far the player is with a level. The next one is the first that is open and not won yet. */
export type PlaceState = 'won' | 'next' | 'open' | 'locked';

/** A map of levels in the same kind of world, in playing order. */
export interface RegionDef {
  readonly id: string;
  readonly name: string;
  /** The id of how it looks, as in its levels. */
  readonly theme: string;
  /** Where the road begins, at the player's village. In tiles, as the places. */
  readonly home: Vec2;
  readonly places: readonly PlaceDef[];
  /** Bends of the road from the world before, which leads to the village. */
  readonly comesFrom?: readonly Vec2[];
  /** Bends of the road from the last place to the next world. */
  readonly goesOn?: readonly Vec2[];
  /** Water that the road crosses. Its line is in tiles from the middle of the screen too. */
  readonly river?: RiverDef;
}
