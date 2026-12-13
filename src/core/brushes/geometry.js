const PI = Math.PI,
  TAU = PI * 2;
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const add = ([x, y], [a, b]) => [x + a, y + b];
const sub = ([x, y], [a, b]) => [x - a, y - b];
const mul = ([x, y], s) => [x * s, y * s];
const lengthOf = ([x, y]) => Math.hypot(x, y);
const unit = (p) => mul(p, 1 / (lengthOf(p) || 1));
const normal = ([x, y]) => [-y, x];
const polar = (a, r = 1) => [Math.cos(a) * r, Math.sin(a) * r];
const deg = (a) => (a * PI) / 180;
const cubic = (a, b, c, d, t) =>
  mix(mix(mix(a, b, t), mix(b, c, t), t), mix(mix(b, c, t), mix(c, d, t), t), t);
// 沿用墨竹 V3 的确定性墨粒和噪声场。每个部件各自取种，编辑一瓣不会改变邻枝。
function hash(x, y, z) {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1446648777)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = smooth(x - i),
    v = smooth(y - j);
  return lerp(
    lerp(hash(i, j, z), hash(i + 1, j, z), u),
    lerp(hash(i, j + 1, z), hash(i + 1, j + 1, z), u),
    v,
  );
}
export function seedOf(id) {
  let n = 5381;
  for (const ch of id) n = Math.imul(n, 33) ^ ch.charCodeAt(0);
  return n;
}

function randomFor(id) {
  let n = seedOf(id);
  return () => {
    n ^= n << 13;
    n ^= n >>> 17;
    n ^= n << 5;
    return (n >>> 0) / 4294967296;
  };
}
export { PI,TAU,clamp,smooth,lerp,mix,add,sub,mul,lengthOf,unit,normal,polar,deg,cubic,hash,noise,randomFor };
