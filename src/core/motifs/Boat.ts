import type { Factory } from '../types'
import { surface } from '../runtime/surface'
import { createBoatArt } from './boatArt.js';

export const create: Factory = (root, view) => {
  const base = surface(root), river = surface(root)
  const art = createBoatArt(base, river, view.dark)
  function resize({W:w,H:h,dpr:d}:import('../types').View){
    const stack = w <= 1024 || h <= 500;
    const u = Math.max(0, Math.min(1, (w - 500) / 210));
    const compact = stack ? 1 - u * u * (3 - 2 * u) : 0;
    const s = stack ? Math.min(w / 627, h / 688) : Math.min(w / 1672, h / 877);
    const x = w * (stack ? .571 : .617) - 178 * s;
    const y = h * (stack ? .791 - .027 * compact : .746);

    art.resize({ w,h,d,x,y,s,stack,compact,density: Math.max(1.6,s*d) })
  }
  resize(view)
  return {
    resize,
    layers: {base, river},
    frame(ms,still) { art.paint(ms/1000,still) },
    pointer(e,ms) { return e.phase === 'down' && art.touch(e.x,e.y,ms/1000,false) }
  }
}
