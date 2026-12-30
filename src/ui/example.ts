import type { Bed, Outline, Placement } from 'platenest';

/** The bracket of 60 × 50 mm on a P1S at 2 mm, as this page lays it out. The test makes it again. */
const bed: Bed = { width: 256, depth: 256, height: 250, allowed: [], excluded: [[[0, 0], [18, 0], [18, 28], [0, 28]]] };
const outline: Outline = [{ outer: [[60, 12], [12, 12], [12, 50], [0, 50], [0, 0], [60, 0]], holes: [] }];
const places: readonly (readonly [x: number, y: number, angle: number])[] = [
  [70, 2, 90], [2, 90, 270], [84, 76, 180], [122, 2, 90], [66, 128, 180],
  [86, 76, 270], [80, 142, 180], [124, 2, 0], [150, 90, 180], [2, 190, 270],
  [94, 156, 180], [212, 52, 180], [164, 104, 180], [66, 208, 180], [226, 66, 180],
  [178, 118, 180], [128, 170, 180], [80, 222, 180], [240, 80, 180], [192, 132, 180],
  [142, 184, 180], [94, 236, 180], [254, 94, 180], [206, 146, 180], [156, 198, 180],
  [108, 250, 180], [220, 160, 180], [170, 212, 180], [234, 174, 180], [184, 226, 180],
  [248, 188, 180], [198, 240, 180], [212, 254, 180], [250, 190, 90],
];

export const EXAMPLE = { bed, outline, placements: places.map(([x, y, angle]): Placement => ({ item: 0, x, y, angle })) };
