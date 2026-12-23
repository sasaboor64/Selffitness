export type Point = readonly [x: number, y: number];

export interface Pose {
  head: Point;
  shoulder: Point;
  elbow: Point;
  hand: Point;
  hip: Point;
  knee: Point;
  ankle: Point;
}

export type Equipment = 'floor' | 'raised' | 'flat' | 'incline' | 'machine';
export type Load = 'none' | 'dumbbell' | 'barbell' | 'lever';

export interface Figure {
  equipment: Equipment;
  load: Load;
  start: Pose;
  finish: Pose;
}

// Side views drawn on a 300 x 190 canvas with the floor at y = 178.
const lying = { head: [72, 112], shoulder: [100, 114], hip: [166, 116], knee: [208, 114], ankle: [206, 166] } as const;
const inclined = { head: [92, 64], shoulder: [110, 86], hip: [160, 130], knee: [206, 126], ankle: [208, 166] } as const;
const seated = { head: [114, 42], shoulder: [112, 74], hip: [116, 124], knee: [164, 124], ankle: [166, 166] } as const;

export const poses = {
  'push-up': {
    equipment: 'floor',
    load: 'none',
    start: { head: [72, 104], shoulder: [98, 112], elbow: [104, 142], hand: [100, 172], hip: [167, 134], knee: [212, 149], ankle: [258, 164] },
    finish: { head: [64, 154], shoulder: [90, 156], elbow: [120, 142], hand: [100, 172], hip: [162, 159], knee: [210, 162], ankle: [258, 164] },
  },
  'incline-push-up': {
    equipment: 'raised',
    load: 'none',
    start: { head: [92, 54], shoulder: [112, 70], elbow: [108, 99], hand: [98, 126], hip: [171, 111], knee: [210, 138], ankle: [250, 166] },
    finish: { head: [67, 97], shoulder: [91, 110], elbow: [122, 104], hand: [98, 126], hip: [159, 134], knee: [204, 150], ankle: [250, 166] },
  },
  'dumbbell-bench-press': {
    equipment: 'flat',
    load: 'dumbbell',
    start: { ...lying, elbow: [102, 80], hand: [102, 46] },
    finish: { ...lying, elbow: [122, 130], hand: [120, 96] },
  },
  'incline-dumbbell-press': {
    equipment: 'incline',
    load: 'dumbbell',
    start: { ...inclined, elbow: [114, 54], hand: [114, 22] },
    finish: { ...inclined, elbow: [128, 110], hand: [130, 76] },
  },
  'barbell-bench-press': {
    equipment: 'flat',
    load: 'barbell',
    start: { ...lying, elbow: [102, 80], hand: [102, 46] },
    finish: { ...lying, elbow: [122, 130], hand: [120, 96] },
  },
  'machine-chest-press': {
    equipment: 'machine',
    load: 'lever',
    start: { ...seated, elbow: [100, 102], hand: [132, 91] },
    finish: { ...seated, elbow: [142, 84], hand: [172, 91] },
  },
} satisfies Record<string, Figure>;

export type FigureName = keyof typeof poses;
