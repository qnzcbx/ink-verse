export type Motif =
  | 'bamboo'
  | 'plum'
  | 'horse'
  | 'shrimp'
  | 'lotus-rain'
  | 'lotus-fish'
  | 'boat'
  | 'pine-crane'
  | 'forest-deer'
  | 'peach-blossom'
  | 'reed-geese'
  | 'chrysanthemum-fence'
  | 'dragonfly-lotus'
  | 'snow-home'
  | 'orchid'
  | 'butterfly'
  | 'mountain'
  | 'fish'
  | 'none'
  | 'lotus'
  | 'rain';
export type Theme = 'light' | 'dark';
export interface Settings {
  bamboo?: BambooOptions;
  theme: Theme;
  animated: boolean;
  interactive: boolean;
  background: 'paper' | 'transparent';
  quality: 'auto' | 'low' | 'medium' | 'high';
}
export interface Options extends Partial<Settings> {
  container: HTMLElement;
  motif: Motif;
}
export interface BambooOptions {
  view?: 'home' | 'study' | 'close' | 'compare';
  mode?: 'ink' | 'axis' | 'shape';
  breeze?: boolean;
  reference?: string;
}
export interface View {
  signal: AbortSignal;
  id: Motif;
  still: boolean;
  bamboo?: BambooOptions;
  W: number;
  H: number;
  dpr: number;
  dark: boolean;
}
export interface Contact {
  phase: 'down' | 'move' | 'up' | 'cancel' | 'leave';
  x: number;
  y: number;
  dx: number;
  dy: number;
}
export type Layers = Partial<
  Record<'wind' | 'water' | 'front' | 'base' | 'river' | 'mask' | 'rgba', HTMLCanvasElement>
>;
export interface Scene {
  ready?: Promise<void>;
  ownReveal?: boolean;
  restOnPause?: boolean;
  background?(transparent: boolean): void;
  layers: Layers;
  resize?(view: View): void;
  frame(ms: number, still: boolean): void;
  pointer(e: Contact, ms: number): boolean;
  destroy?(): void;
}
export type Factory = (root: HTMLElement, view: View) => Scene;
