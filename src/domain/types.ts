export type WalkCapacity = 'under10' | '10to20' | '20to40' | 'over40';

export interface Profile {
  name: string;
  heightCm: number | null;
  weightKg: number | null;
  /** Optional. Only used to estimate heart-rate zones. */
  age: number | null;
  walkCapacity: WalkCapacity;
  /** Local date and time, `YYYY-MM-DDTHH:mm`. */
  raceAt: string;
  raceKm: number;
  /** Organiser's cut-off in minutes, null when unknown. */
  cutoffMin: number | null;
  createdAt: number;
}

export interface Settings {
  theme: 'system' | 'light' | 'dark';
  voice: boolean;
  haptics: boolean;
}

/** Daily check-in. Every value is entered by the user; nothing is inferred. */
export interface CheckIn {
  date: string;
  fatigue: number;
  soreness: number;
  sleep: 1 | 2 | 3 | 4 | 5;
  jointPain: boolean;
  ill: boolean;
  redFlag: boolean;
  restingHr: number | null;
  at: number;
}

export type TalkTest = 'easy' | 'short' | 'cannot';

export interface EffortLog {
  rpe: number;
  talk: TalkTest;
  hr: number | null;
  atSec: number;
}

export type SessionEnd = 'completed' | 'ended-early' | 'fatigue-stop' | 'symptom-stop';

export interface SessionRecord {
  id: string;
  date: string;
  startedAt: number;
  /** Plan day 1-5, or null for a free session. */
  planDay: number | null;
  title: string;
  activeSec: number;
  end: SessionEnd;
  completed: { exerciseId: string; sec: number }[];
  skipped: string[];
  efforts: EffortLog[];
  finalRpe: number | null;
}

export type MoveMode = 'walk' | 'run';

export interface ActivityRecord {
  id: string;
  date: string;
  startedAt: number;
  source: 'gps' | 'manual';
  distanceM: number;
  durationSec: number;
  walkM: number;
  runM: number;
  walkSec: number;
  runSec: number;
  rpe: number | null;
}
