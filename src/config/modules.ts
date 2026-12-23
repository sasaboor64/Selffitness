export interface Module {
  id: string;
  name: string;
  summary: string;
  /** Heading above the practical task at the end of each lesson. */
  taskHeading: string;
  /** Shown at the top of every lesson in the module. */
  caution?: string;
  /** Whether the task is something to record in the workout log. */
  usesLog: boolean;
}

/** Modules in the order learners see them. IDs are permanent. */
export const modules = [
  {
    id: 'training-basics',
    name: 'Training basics',
    summary: 'Read a workout, choose your weights and keep improving.',
    taskHeading: 'At your next workout',
    usesLog: true,
  },
  {
    id: 'eating-for-training',
    name: 'Eating for training',
    summary: 'Get enough protein and energy from everyday food, without a strict diet.',
    taskHeading: 'Try this week',
    caution:
      'This is general advice for healthy adults. Talk to a doctor or dietitian first if you are pregnant or breastfeeding, have diabetes, kidney disease or another condition, take regular medicine, or have ever had an eating disorder.',
    usesLog: false,
  },
] as const satisfies Module[];

export type ModuleId = (typeof modules)[number]['id'];
