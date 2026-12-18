import type { Options, Settings, Contact, Factory, Scene, Motif, Theme } from '../types';
import { motifOpacity } from '../math';

// Only start these requests when fish is selected. Avoid a second waterfall
// for the shared chunks, and keep no scene, canvas or input state here.
let fishModule: Promise<typeof import('../motifs/Fish')> | undefined;
function loadFish() {
  return (fishModule ??= Promise.all([
    import('../motifs/Fish'),
    import('../motifs/swimmers'),
    import('../brushes/waterInk'),
    import('../brushes/geometry.js'),
    import('./surface'),
    import('../layout/sceneLayout'),
  ]).then(([fish]) => fish, (error) => {
    fishModule = undefined;
    throw error;
  }));
}

const loaders = {
  bamboo: () => import('../motifs/Bamboo'),
  plum: () => import('../motifs/Plum'),
  horse: () => import('../motifs/Horse'),
  shrimp: () => import('../motifs/Shrimp'),
  lotus: () => import('../motifs/LotusRain'),
  'lotus-rain': () => import('../motifs/LotusRain'),
  'lotus-fish': () => import('../motifs/LotusFish'),
  rain: () => import('../motifs/Rain'),
  boat: () => import('../motifs/Boat'),
  'pine-crane': () => import('../motifs/PineCrane'),
  'forest-deer': () => import('../motifs/ForestDeer'),
  'peach-blossom': () => import('../motifs/PeachBlossom'),
  'reed-geese': () => import('../motifs/ReedGeese'),
  'chrysanthemum-fence': () => import('../motifs/ChrysanthemumFence'),
  'dragonfly-lotus': () => import('../motifs/DragonflyLotus'),
  butterfly: () => import('../motifs/Butterfly'),
  orchid: () => import('../motifs/Orchid'),
  'snow-home': () => import('../motifs/SnowHome'),
  mountain: () => import('../motifs/Mountain'),
  fish: loadFish,
};
const hosts = new WeakMap<HTMLElement, { users: number; position: string; changed: boolean }>();
function acquire(host: HTMLElement) {
  const entry = hosts.get(host) ?? {
    users: 0,
    position: host.style.position,
    changed: getComputedStyle(host).position === 'static',
  };
  if (!entry.users++ && entry.changed) host.style.position = 'relative';
  hosts.set(host, entry);
  return () => {
    if (--entry.users) return;
    hosts.delete(host);
    if (entry.changed && host.style.position === 'relative') host.style.position = entry.position;
  };
}
export class Stage {
  protected host: HTMLElement;
  protected settings: Settings;
  protected paused = false;
  protected disposed = false;
  protected reduced = false;
  protected width = 0;
  protected height = 0;
  protected ratio = 1;
  protected age = 0;
  protected root = document.createElement('div');
  private release: () => void;
  private factory?: Factory;
  private scene?: Scene;
  private pending?: AbortController;
  private view?: import('../types').View;
  private mounted?: Promise<void>;
  private last = -Infinity;
  readonly ready: Promise<void>;
  get layers() {
    return { ...this.scene?.layers };
  }
  constructor({ container, motif, ...options }: Options) {
    this.host = container;
    this.release = acquire(container);
    this.settings = {
      theme: 'light',
      background: 'paper',
      animated: true,
      interactive: false,
      quality: 'auto',
      ...options,
    };
    this.root.className = 'ink-verse';
    this.root.setAttribute('aria-hidden', 'true');
    Object.assign(this.root.style, {
      position: 'absolute',
      inset: '0',
      overflow: 'hidden',
      pointerEvents: 'none',
      isolation: 'isolate',
    });
    container.prepend(this.root);
    this.paper();
    this.ready = this.setMotif(motif);
  }
  private paper() {
    this.root.style.background =
      this.settings.background === 'transparent'
        ? 'transparent'
        : this.settings.theme === 'dark'
          ? '#171c1d'
          : '#f8f6f0';
  }
  protected get still() {
    return this.reduced || !this.settings.animated;
  }
  protected get runnable() {
    return (
      !this.disposed &&
      !this.paused &&
      !!this.width &&
      !!this.height &&
      !this.still &&
      !!this.scene &&
      !this.mounted
    );
  }
  protected sync() {}
  private owner?: AbortController;
  private clear() {
    this.owner?.abort();
    this.view = undefined;
    this.scene?.destroy?.();
    for (const c of Object.values(this.layers)) c.width = c.height = 0;
    this.scene = undefined;
    this.root.replaceChildren();
  }
  private rebuild() {
    this.clear();
    this.mounted = undefined;
    if (this.factory && this.width && this.height) {
      const owner = (this.owner = new AbortController());
      this.view = {
        W: this.width,
        H: this.height,
        dpr: this.ratio,
        dark: this.settings.theme === 'dark',
        still: this.still,
        signal: owner.signal,
        id: this.root.dataset.motif as Motif,
        bamboo: this.settings.bamboo,
      };
      const scene = (this.scene = this.factory(this.root, this.view));
      scene.background?.(this.settings.background === 'transparent');
      if (scene.ready) {
        const job = (this.mounted = scene.ready.then(() => {
          if (owner.signal.aborted) return;
          this.mounted = undefined;
          this.draw(true);
          this.sync();
        }));
        job.catch(() => {
          if (!owner.signal.aborted) {
            this.mounted = undefined;
            this.clear();
            this.sync();
          }
        });
      } else this.draw(true);
    }
    this.sync();
  }
  setMotif(id: Motif): Promise<void> {
    if (this.disposed) return Promise.reject(new DOMException('Destroyed', 'AbortError'));
    if (id !== 'none' && !Object.hasOwn(loaders, id))
      return Promise.reject(new DOMException(id, 'NotSupportedError'));
    this.pending?.abort();
    const token = (this.pending = new AbortController());
    const result = new Promise<void>((resolve, reject) => {
      token.signal.onabort = () => reject(token.signal.reason);
      const load =
        id === 'none' ? Promise.resolve(undefined) : loaders[id as keyof typeof loaders]();
      load
        .then(async (module) => {
          if (token.signal.aborted) return;
          this.age = 0;
          this.factory = module?.create;
          this.root.dataset.motif = id;
          this.rebuild();
          while (this.mounted && !token.signal.aborted) await this.mounted;
          resolve();
        })
        .catch(reject);
    });
    result.catch(() => {}); // superseded before the caller observes ready
    return result;
  }
  protected size(w: number, h: number, d: number) {
    if (this.disposed) return;
    const ratio = Math.min(d, 1.55);
    if (w === this.width && h === this.height && ratio === this.ratio) return;
    this.width = w;
    this.height = h;
    this.ratio = ratio;
    if (w && h && this.scene?.resize) {
      this.scene.resize(Object.assign(this.view!, { W: w, H: h, dpr: ratio }));
      this.draw(true);
      this.sync();
    } else this.rebuild();
  }
  protected draw(force = false) {
    if (!this.scene || this.mounted) return;
    const still = this.still || (this.paused && !!this.scene.restOnPause);
    this.view!.still = still;
    const ms = still ? 0 : this.age;
    if (
      !force &&
      ms - this.last <
        (this.settings.quality === 'low' || this.settings.quality === 'medium' ? 55 : 40)
    )
      return;
    this.last = ms;
    this.root.style.opacity = String(
      still || this.scene.ownReveal ? 1 : motifOpacity(ms / 1000),
    );
    this.scene.frame(ms, still);
  }
  protected input(e: Contact) {
    if (!this.scene || this.paused || this.disposed || this.mounted || !this.settings.interactive)
      return false;
    if (this.still && this.view?.id !== 'plum') return false;
    if (e.phase === 'up' || e.phase === 'cancel' || e.phase === 'leave') {
      if (this.scene?.layers.rgba) this.scene.pointer(e, this.age);
      return false;
    }
    return this.scene!.pointer(e, this.age);
  }
  setTheme(theme: Theme) {
    this.configure({ theme });
  }
  configure(update: Partial<Settings>) {
    if (this.disposed) return;
    const previous = this.settings;
    this.settings = { ...previous, ...update };
    this.paper();
    if (previous.theme !== this.settings.theme || previous.bamboo !== this.settings.bamboo)
      this.rebuild();
    else {
      if (previous.background !== this.settings.background)
        this.scene?.background?.(this.settings.background === 'transparent');
      if (previous.animated !== this.settings.animated) this.draw(true);
    }
    this.sync();
  }
  pause() {
    this.paused = true;
    if (this.scene?.restOnPause) this.draw(true);
    this.sync();
  }
  resume() {
    this.paused = false;
    this.sync();
  }
  destroy() {
    if (this.disposed) return;
    this.disposed = true;
    this.pending?.abort();
    this.clear();
    this.root.remove();
    this.release();
    this.sync();
  }
}
