export interface Point4D {
  x: number;
  y: number;
  z: number;
  w: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface ColorChannel {
  id: number;
  name: string;
  shortName: string;
  hex: string;
  frequency: number;
}

export interface Facet {
  id: string;
  colorId: number;
  vertices: Point4D[];
}

export type ProjectionMode = 'perspective' | 'isometric';

export interface RotationAngles {
  xy: number;
  xz: number;
  yz: number;
  xw: number;
  yw: number;
  zw: number;
}

export interface PuzzleDefinition {
  id: string;
  name: string;
  shortName: string;
  facets: Facet[];
  defaultAngles: RotationAngles;
  cadence: number[];
  maxRadius: number;
}

export interface PuzzleSaveState {
  aligned: Record<string, true>;
  score: number;
  streak: number;
  bestStreak: number;
  hits: number;
  misses: number;
  elapsedSec: number;
  completed: boolean;
  bestScore?: number;
  bestTimeSec?: number;
  bestAccuracy?: number;
}

export interface GameStats {
  alignedCount: number;
  totalCount: number;
  percent: number;
  remainingByColor: Record<number, number>;
  totalByColor: Record<number, number>;
  accuracy: number;
  isComplete: boolean;
}

export interface MoveResult {
  kind: 'matched' | 'mismatch' | 'already-aligned';
  nextState: PuzzleSaveState;
  justCompleted: boolean;
  targetColorId: number;
  pointsDelta: number;
  channelCleared: boolean;
}
