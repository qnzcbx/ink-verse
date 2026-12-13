// 按宿主可用尺寸取景，含平板竖持与手机横持。具体景物保留各自的比例和锚点。
export function stacked(w: number, h: number) {
  return w <= 850 || h <= 500 || (w <= 1024 && h > w);
}

