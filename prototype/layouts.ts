import type { MapDef } from '../src/sim/types';
export interface Option { letter: string; name: string; note: string; map: MapDef }
const o = (letter: string, name: string, note: string, width: number, height: number, ...c: number[][]): Option =>
  ({ letter, name, note, map: { id: name, width, height, path: c.map(([x, y]) => ({ x: x!, y: y! })) } });
export const levels: Record<string, { title: string; options: Option[] }> = {
  '1': { title: 'Level 1: Valley', options: [
    o('A', 'As it is now', 'Two calm bends.', 14, 9, [0,2],[4,2],[4,6],[9,6],[9,3],[13,3]),
  ]},
  '2': { title: 'Level 2: Horseshoe', options: [
    o('A', 'Sideways U', 'In and out on the left. Big field inside.', 12, 11, [0,2],[9,2],[9,8],[0,8]),
    o('B', 'Hanging U', 'In and out at the back. Village behind the map.', 12, 11, [2,0],[2,8],[9,8],[9,0]),
    o('C', 'Stepped U', 'More corners, narrower inside.', 12, 11, [0,1],[7,1],[7,3],[10,3],[10,7],[7,7],[7,9],[0,9]),
  ]},
  '3': { title: 'Level 3: Switchback', options: [
    o('A', 'Three long lanes', 'Long straight runs, few corners.', 18, 11, [0,1],[15,1],[15,5],[2,5],[2,9],[17,9]),
    o('B', 'Comb', 'Many short lanes close together.', 18, 11, [2,0],[2,8],[6,8],[6,2],[10,2],[10,8],[14,8],[14,2],[17,2]),
    o('C', 'Uneven zigzag', 'Lanes of different lengths, open corners.', 18, 11, [0,9],[3,9],[3,1],[7,1],[7,6],[11,6],[11,3],[14,3],[14,9],[17,9]),
  ]},
  '4': { title: 'Level 4: Crossing', options: [
    o('A', 'One loop', 'One crossing, leaves at the front.', 15, 13, [0,6],[10,6],[10,2],[5,2],[5,12]),
    o('B', 'Two crossings', 'Crosses its first lane twice.', 15, 13, [0,4],[12,4],[12,10],[8,10],[8,1],[4,1],[4,12]),
    o('C', 'Return loop', 'Leaves near where it came in.', 15, 13, [0,1],[5,1],[5,11],[11,11],[11,6],[0,6]),
  ]},
  '5': { title: 'Level 5: Ambush', options: [
    o('A', 'One step', 'Two bends in the middle.', 11, 8, [0,2],[5,2],[5,5],[10,5]),
    o('B', 'One corner', 'A single bend.', 11, 8, [0,5],[7,5],[7,0]),
    o('C', 'Drop', 'Back to front, the shortest.', 11, 8, [3,0],[3,4],[7,4],[7,7]),
  ]},
  '5b': { title: 'Level 5: more complex layouts', options: [
    o('D', 'Spiral', 'Winds inwards, then cuts straight out over two of its own lanes.', 13, 11, [0,1],[11,1],[11,9],[2,9],[2,4],[8,4],[8,6],[5,6],[5,0]),
    o('E', 'Swirl', 'Curls into the middle and back out. Never crosses itself.', 15, 11, [0,1],[11,1],[11,7],[7,7],[7,3],[3,3],[3,9],[14,9]),
    o('F', 'Knot', 'Crosses itself three times.', 15, 12, [0,5],[12,5],[12,2],[3,2],[3,9],[9,9],[9,0]),
    o('G', 'Maze', 'Small map, nine corners, little room to build between lanes.', 11, 9, [0,1],[4,1],[4,3],[1,3],[1,7],[5,7],[5,5],[7,5],[7,1],[9,1],[9,8]),
  ]},
};
