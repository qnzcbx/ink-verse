export const crop: { left: number; top: number; width: number; height: number };
export type HorseLayout = { stack: boolean; x: number; y: number; s: number };
export type HorseArt = {
  canvas: HTMLCanvasElement;
  locks: { points: number[][]; opacity: number; tail: boolean }[];
};
type GrassFloret = {
  u: number;
  length: number;
  side: number;
  spread: number;
  width: number;
  alpha: number;
};
type Grass =
  | {
      kind: 'blade';
      matrix: DOMMatrix;
      pts: number[][];
      alpha: number;
      shade: number;
      phase: number;
      sway: number;
    }
  | {
      kind: 'plume';
      matrix: DOMMatrix;
      ctrl: number[][];
      alpha: number;
      phase: number;
      sway: number;
      florets: GrassFloret[];
    };
export function paintHorse(dark: boolean, signal: AbortSignal): Promise<HorseArt | undefined>;
export function paintLandscape(
  c: CanvasRenderingContext2D,
  dark: boolean,
  w: number,
  h: number,
  layout: HorseLayout,
  art: HorseArt,
): Grass[];
export function paintWind(
  c: CanvasRenderingContext2D,
  dark: boolean,
  layout: HorseLayout,
  art: HorseArt,
  grasses: Grass[],
  seconds: number,
): void;
