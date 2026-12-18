# 墨韵 · Ink Verse

MIT 授权。独立 Canvas2D 场景库，Vue 3 可选。只读 `motifs` 列出十八个正式意象。兼容入口 `lotus` 复用无雨荷景，`rain` 独立降雨，`none` 清场。没有关键词识别、题字和流体引擎。

| 意象 | 意象 | 意象 |
|---|---|---|
| mountain 山有清风 | bamboo 疏竹曳影 | plum 梅枝映雪 |
| fish 鱼游浅底 | lotus-rain 菡萏微雨 | lotus-fish 鱼戏莲叶 |
| shrimp 群虾戏水 | horse 骏马踏风 | boat 轻舟入梦 |
| pine-crane 松鹤栖云 | forest-deer 鹿隐幽林 | peach-blossom 桃之夭夭 |
| reed-geese 芦汀归雁 | chrysanthemum-fence 东篱秋菊 | dragonfly-lotus 蜻蜓点水 |
| snow-home 雪夜归庐 | orchid 幽兰听风 | butterfly 蝶入花间 |

`butterfly` 的蝴蝶停在蔷薇上，约每 16 秒舒展一次四翅。开启 `interactive` 后，掠过枝叶可带起局部微风，靠近蝴蝶可触发展翅。减动模式和关闭动画时保持合翅。竖屏优先取景蝴蝶和承托花朵。

`orchid` 的山崖、疏林、岩石和水面按主题缓存。兰叶与花梗沿各自的笔路随风弯曲。开启 `interactive` 后，划过兰叶可轻扰叶尖，轻点水面可泛起涟漪。关闭动画或启用系统减动会回到静态画面。窄屏保留两朵花、花苞与兰根，长叶自然出画。

`snow-home` 依次叠放 `base`（寒林、村舍、归人和足迹）、`front`（局部灯火）和 `wind`（三层风雪）。开启 `interactive` 后划过可轻扰附近雪花，减动时保留静态雪景与灯光。透明模式移除天空底色。明暗主题各缓存一套母稿，支持时使用 Worker 和 OffscreenCanvas 建稿，否则在主线程分段绘制。首次切入请等待 `ready` 或 `setMotif` 完成。

`reed-geese` 的 `base` 层绘制秋岸、远山和水纹，`wind` 层绘制随风摇曳的芦苇及原地振翅、滑翔的雁群。减少动态时保留完整静景。

`dragonfly-lotus` 按 `base`（水岸、莲蓬和蜻蜓身体）、`water`（交互涟漪）、`wind`（四翼与芦苇）依次叠放。蜻蜓每 14 秒轻展四翼一次，左下角的高苇随风轻摆，低处的草丛保持稳定。开启 `interactive` 后点击或轻触湖面会产生涟漪，划过时留下较淡的水纹。关闭交互后已有涟漪自然消退。暂停、关闭动画或系统减动时清除涟漪并恢复静栖。受控宿主只需转发水面指针事件，输入框等控件自行处理输入。

以 `motifs[].id` 保存选景，用 `motifs[].name` 展示中文名。

## 安装

```sh
npm install ink-verse
# 或
pnpm add ink-verse
```

使用 ESM 和支持动态导入的构建工具。原生入口和受控入口无需 Vue。使用 `ink-verse/vue` 时请在宿主项目中安装 Vue 3.5 或更高的 3.x 版本。

## 使用

给容器设置明确宽高。预览页按 Esc 隐藏或恢复控件，也可点击画面恢复。透明模式透出示例页自己的底色。

```ts
import { InkVerse } from 'ink-verse'
const scene = new InkVerse({ container: document.querySelector('main')!, motif:'boat', interactive:true })
await scene.ready
await scene.setMotif('forest-deer') // 也可切换到 'pine-crane' 等其他意象
scene.setTheme('dark')
scene.configure({ interactive:false, background:'transparent' })
scene.resize()
scene.pause()
scene.resume()
// 宿主卸载时
scene.destroy()
```

Vue 从 `ink-verse/vue` 导入 InkVerse，使用 `<InkVerse motif="fish" theme="dark" :interactive="true" />`。监听 ready 和 error。默认浅色纸底、动画开启、交互关闭、质量 auto。low/medium 最短绘制间隔 55 ms，auto/high 40 ms。系统减动优先。关闭动画展示完整静帧，暂停默认保留当前画面，蜻蜓点水会回到静栖姿态。前景内容放在背景容器外，宿主负责遮挡。Vue 示例可切换十八景、主题、透明和交互。Enter 提交到本地回显，Esc 清空。

ready 表示首次模块及可用尺寸下的首帧已准备，入场渐显另计。零尺寸时仅完成加载，非零时再绘制。每次 setMotif 的 Promise 独立，合法新请求或销毁会使未完成请求以 AbortError 拒绝。下载失败向调用方传递错误，可选择其他景物。销毁幂等，销毁后 setMotif 拒绝，其他操作不再绘制。动态 import 无法中断下载，同步绘画期间不会抢占执行。

实验入口 `ink-verse/adapter` 导出 ControlledVerse。传相同构造参数，调用 resize(width,height,dpr)、frame(入场后毫秒数,是否减动)、pointer({phase,x,y,dx,dy})，坐标为容器 CSS 像素。按时间递增驱动。layers 提供只借用的 base/river、base/mask、rgba、base、base/wind、base/water、base/water/wind、base/front/wind 或 rgba/front（鱼荷先鱼后荷）；换景、换色、尺寸变化后重新取引用。受控实例仍挂载到指定容器，可用独立容器承载，禁止重复合成。无内部 RAF 或事件绑定，宿主负责时间与可见性。

### 桃之夭夭

使用 `motif: 'peach-blossom'`。受控合成按 `base`（静景）和 `wind`（落花与水纹）顺序叠放。明暗主题各缓存一套透明母稿，首次切入等候 ready。通过指针轻扫拨动空中花瓣，轻触近花可放出单瓣。静止或减动模式保留水面浮花，停止飘落与触发。

## 本地开发

运行 `pnpm install --frozen-lockfile`、`pnpm build`、`pnpm dev --port 5187 --strictPort`，访问 [画廊](http://127.0.0.1:5187/examples/vanilla/) 或 [Vue 示例](http://127.0.0.1:5187/examples/vue-consumer/)。

## Vercel 静态 Demo

在 Vercel 导入仓库，将 Root Directory 指向包含 `vercel.json` 的 ink-verse 目录。仓库根目录就是本项目时保留默认值。使用仓库中的 pnpm 锁文件，清除项目面板里冲突的构建与输出覆盖项。

| 配置 | 值 |
|---|---|
| Framework Preset | Vite |
| Build Command | `pnpm build:demo` |
| Output Directory | `dist-demo` |

`vite.demo.config.ts` 构建三个独立 HTML 入口。访问 `/` 自动跳转至 `/examples/vanilla/`，Vue 首页可直接访问 `/examples/vue-consumer/`。保持文件系统路由，无需 SPA 全路径重写。构建产物由部署平台生成，无需提交。

本地静态预览可在项目根目录运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm build:demo
python -m http.server 5190 --bind 127.0.0.1 --directory dist-demo
```

打开 [首页](http://127.0.0.1:5190/) 或 [Vue 示例](http://127.0.0.1:5190/examples/vue-consumer/)。安装 Python Playwright 和 Chromium 后，可运行 `python scripts/demo.py`。脚本会用临时端口单独托管 `dist-demo`，检查跳转、十八景、主题、交互与资源请求。

组件库仍用 `pnpm build` 和 `vite.config.ts`，入口与类型声明输出到 `dist`。两个构建可独立执行。

## 0.1.1 变更

梅景在非零容器尺寸或设备像素比变化时原位更新取景和命中坐标。正在扩散、驻留或褪色的花朵沿用原来的显色进度，暂停期间也可调整尺寸。鱼景首次选择时并行加载所需的共享模块，后续选择复用模块，不保留已退出场景。公开 API 不变。零尺寸卸载、切换意象和更换主题仍会重建画面。

## 复验

Python 需 Playwright Chromium 和 Pillow。构建并保持 5187 开发服务运行，并另开终端以 `python -m http.server 5188 --bind 127.0.0.1` 直接服务构建产物，在项目根依次运行：

```sh
pnpm test
python scripts/controlled.py
python scripts/peach.py
python scripts/reed-geese.py
python scripts/chrysanthemum-fence.py
python scripts/dragonfly-lotus.py
python scripts/dragonfly-perf.py
python scripts/orchid.py
python scripts/butterfly.py
python scripts/snow-home.py
python scripts/snow-perf.py
python scripts/a3.py
python scripts/perf.py
node scripts/baseline.mjs
python scripts/compare.py
```

最后两项需要同级墨息为指定干净基线。基准构建仅写本项目 test-results/reference。打开 `test-results/compare/index.html` 切换宽度与主题。测试输出为本地材料，不随库发布。
