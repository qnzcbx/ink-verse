import { paint } from './paint';

self.onmessage = async (event: MessageEvent<boolean>) => {
  try {
    const art = await paint(event.data);
    if (!art) return;
    const images = [art.sky, art.paper, art.plain, art.hills.image, art.tree.image, art.home.image];
    self.postMessage(art, { transfer: images as ImageBitmap[] });
  } catch {
    // 部分浏览器有 OffscreenCanvas，但没有可转交的 2D 实现。
    self.postMessage(null);
  }
};
