export const motifs = Object.freeze(
  [
    ['mountain', '山有清风'],
    ['bamboo', '疏竹曳影'],
    ['plum', '梅枝映雪'],
    ['fish', '鱼游浅底'],
    ['lotus-rain', '菡萏微雨'],
    ['lotus-fish', '鱼戏莲叶'],
    ['shrimp', '群虾戏水'],
    ['horse', '骏马踏风'],
    ['boat', '轻舟入梦'],
    ['pine-crane', '松鹤栖云'],
    ['forest-deer', '鹿隐幽林'],
    ['peach-blossom', '桃之夭夭'],
    ['reed-geese', '芦汀归雁'],
    ['chrysanthemum-fence', '东篱秋菊'],
    ['dragonfly-lotus', '蜻蜓点水'],
    ['snow-home', '雪夜归庐'],
    ['orchid', '幽兰听风'],
    ['butterfly', '蝶入花间'],
  ].map(([id, name]) => Object.freeze({ id: id as import('./core/types').Motif, name })),
);
export { InkVerse } from './core/InkVerse';
export type { Motif, Options, Settings, Theme, BambooOptions } from './core/types';
