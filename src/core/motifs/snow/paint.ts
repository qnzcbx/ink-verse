import { palette } from './ink';
import { grove } from './grove';
import { cottage } from './cottage';
import { field, fibers, mountains, washSky } from './winter';

export async function paint(dark: boolean, signal?: AbortSignal) {
  const p = palette(dark);
  const sky = washSky(p),
    paper = fibers();
  if (signal) await yieldTask();
  if (signal?.aborted) return;
  const plain = field(p),
    hills = mountains(p);
  if (signal) await yieldTask();
  if (signal?.aborted) return;
  const tree = grove(p);
  if (signal) await yieldTask();
  if (signal?.aborted) return;
  return { sky, paper, plain, hills, tree, home: cottage(p) };
}

const yieldTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
export type Artwork = Awaited<ReturnType<typeof paint>>;
