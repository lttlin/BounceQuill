# BounceQuill

[English](README.md) · [机器可读索引](src/catalog.json) · [AI 接入指南](docs/AI.md)

**[拖动卡片试手感 ↗](https://lttlin.github.io/BounceQuill/#swipe)**

## 松手之后，还要弹几下？

把最上面的卡片拖出一点，松手。固定默认曲线，把阻尼从 19 调到 12，再试一次。弹簧越过目标的幅度从 12.5% 增至 31.1%，稳定时间也从 339 毫秒延长到 639 毫秒。

挑好手感，可以复制组件，也可以分享带参数的链接。已经接入旧版的页面仍然可以监听 `openmotion:change`。

![BounceQuill 中文工作台中，滑动卡片堆正在预览内华达山脉，右侧可调整速度、弹性和阻尼](docs/workbench.zh-CN.png)

<details>
<summary>展开查看操作示例</summary>

![已保存的拖拽开关预设，包含速度、弹性、阻尼和颜色](docs/practice.zh.png)

</details>

## 体验六种交互

| ID | 示例 | 操作 |
| --- | --- | --- |
| `swipe` | 滑动卡片堆 | 拖动切换风景，短距离拖动会弹回。也可以点击或按 ← / →。 |
| `expand` | 共享元素展开 | 点击、按回车或空格展开步道详情，按 Esc 收起。 |
| `toggle` | 拖拽开关 | 滑块松开后吸附到最近的一侧，也可用 ← / → 指定状态。 |
| `confirm` | 收藏确认 | 点击收藏或撤销，以对勾和彩色纸屑反馈。仅修改当前示例状态。 |
| `layout` | 布局切换 | 在网格和列表间切换，保持同一组 DOM 元素。 |
| [`panel`](http://127.0.0.1:4311/#panel) | 弹簧折叠面板 | 点击标题、按回车或空格切换开合。按 Tab 移至路线备注，展开后观察高度变化。按 Esc 收起面板并将焦点移回标题。 |

按 **Ctrl/Cmd + K** 搜索 ID、标签或六种语言的标题。每个组件都支持独立链接，例如 [#toggle](http://127.0.0.1:4311/#toggle)。点击重播会触发下一次过渡。速度、弹性、阻尼和配色在切换组件时保留。曲线展示 0.94 秒内的弹簧单位阶跃响应。开启减少动态效果后，过渡直接到达终点。系统已启用此偏好时会自动生效。

界面支持 English、简体中文、繁體中文、日本語、한국어、Español。手动选择保存在本机浏览器。没有记录时按浏览器偏好顺序匹配语言及地区。中文识别简繁脚本，台湾、香港、澳门默认匹配繁体。没有匹配项或翻译缺失时回退到英文。文案位于 [src/locales](src/locales)。

选择「跟随浏览器」会清除手动语言偏好。浏览器语言变化时，工作台和导出文案会一起更新，动效参数保持不变。

## 比较弹簧曲线

点击图表下方的「固定当前曲线」，焦点会移到速度滑块。用方向键或拖动滑块，即可对比当前曲线（实线）和参考曲线（虚线）。两条线使用相同的纵轴刻度和 0.94 秒时间窗。滑块旁带图钉的数字是参考值，三项数值都相同时图例会显示等号。

点击图表下方的「0–940 ms」可查看两项读数的判定方法。

- **最大超调**表示前 940 毫秒内越过目标的最大距离占预期行程的百分比。例如移动 100 像素，超调 12% 表示最多越过目标 12 像素。「无」表示这段时间内没有越过目标，正超调小于 0.1% 时显示 `<0.1%`。
- **稳定 ±2%** 表示从动作开始到进入目标值的 ±2% 范围并一直保持所需的时间。计算会检查图表结束后的回弹。`>940 ms` 表示在图示时间内还没有稳定。

每列都按对应速度计算一次连续的弹簧响应。读数与设备帧率和实际拖动距离无关。开启「减少动态效果」后预览立即到达目标，仍可比较两列读数。

「恢复参考值」只还原速度、弹性和阻尼，保留当前配色和减少动态效果设置。「清除」会移除参考曲线，滑块数值保持不变。可用 Tab 键移动到按钮，按回车或空格操作。

参考曲线只保存在当前页面的内存中。切换组件或语言、应用预设、前进、后退和重置时均会保留，刷新页面后清除。预览、分享预设和 HTML、React、Vue 导出始终只使用当前设置。

## 在本机收藏预设

点击「复制代码」旁的「我的预设」，窄屏上点击书签图标。为当前交互命名，点击「保存」或按回车。可以先应用下方的「拖拽开关」示例，保存为「轻柔回弹」，再切换到「弹簧折叠面板」。重新打开「我的预设」，点击「应用」，即可恢复开关和 1.15 倍速度、60% 弹性、18 阻尼。

每条预设都列出组件和参数。「重命名」只修改名称。「移除」需要二次确认，焦点默认停在「取消」上。按 Esc 可取消编辑或移除，再按一次关闭列表。最多保存 100 条预设，名称不超过 48 个字符，不能重名。同一组参数可以用不同名称分别保存。

收藏保存在当前浏览器的本站存储中，每条只记录名称和下文所示的已校验预设片段。应用预设时，界面语言、导出格式、固定的参考曲线和系统动效偏好保持不变。即使系统强制减少动态效果，预设仍记录你自己选择的开关值。名称不会进入分享链接或导出文件。

损坏的记录会被跳过。存储受限或空间不足时，弹窗会提示更改只在当前页面生效，刷新后会丢失。需要另存参数时，可复制分享片段。

## 分享预设

点击「复制代码」旁的箭头，选择「分享预设」。可以直接复制当前配置，也可以粘贴以下片段并点击「应用」。把片段接在任意 BounceQuill 工作台的网址后也可打开预设。修改参数后，地址栏里的预设会同步更新，方便收藏。

~~~text
#toggle?v=1&speed=1.15&bounce=60&damping=18&color=7658eb&reduce=0
~~~

分享片段只包含组件编号、速度、弹性、阻尼、颜色和减少动效开关。不会复制域名、路径、页面查询参数和语言。接收方保留自己的语言及系统减少动效偏好。未知组件、额外字段和超出控件范围的值都会被拒绝。

## 复制或下载

切换到“代码”选择格式，再复制或下载。复制按钮旁的箭头也能直接选择格式。每份示例包含当前参数、语言、所需插画和 MIT 许可，交互从初始状态开始。

- `.html` 可以直接双击打开，支持离线运行。
- `.jsx` 可默认导入支持 JSX 的 React 项目。
- `.vue` 可导入支持单文件组件的 Vue 3 项目。

React 和 Vue 示例在挂载时创建 Shadow DOM，卸载时清理监听器和动画，仅需对应框架。浏览器需支持 Shadow DOM、Pointer Events、容器单位和 CSS `color-mix()`。弹簧折叠面板还会使用 `ResizeObserver` 和 `inert`。工作台使用 JSON 导入属性。若项目采用严格的内容安全策略，需要适配示例中的内联样式和脚本。

### 在应用中接收交互结果

React 组件可通过 `onValueChange` 接收新值，Vue 组件监听 `value-change` 即可。

~~~jsx
<DragSwitch onValueChange={setEnabled} />
~~~

~~~vue
<DragSwitch @value-change="setEnabled" />
~~~

开关、展开卡片、收藏和折叠面板返回布尔值，滑动卡片堆返回从 0 开始的卡片编号，布局切换返回 `grid` 或 `list`。组件内部管理交互状态。原有的 `openmotion:change` 冒泡事件仍然可用，`event.detail.value` 包含同一个值。每个业务动作选一种监听方式即可。

### 复用弹簧折叠面板

保留 `.content` 容器，把其中的行程替换为自己的内容。文字换行或新增条目时，面板会重新测量高度。外层面板默认收起，展开时返回 `true`，收起时返回 `false`。连续点击会从当前可见高度反向过渡。调整内容高度或切换内部备注不会触发外层回调。

### 命令行导出

```sh
node scripts/export.mjs panel html '{"language":"zh-Hans","color":"#7658eb","bounce":55}' > SpringPanel.html
node scripts/export.mjs toggle react '{"language":"zh-Hans","color":"#6454eb"}' > DragSwitch.jsx
node scripts/export.mjs expand vue '{"language":"zh-Hant","speed":0.85}' > SharedExpand.vue
node scripts/export.mjs swipe html '{"language":"ja"}' > SwipeStack.html
```

也可保留 `src` 的目录结构，在页面中放置空的 `<div id="demo"></div>`，再通过浏览器模块接入。

```js
import { createMotion } from './src/library.js'

const host = document.querySelector('#demo')
host.addEventListener('openmotion:change', event => console.log(event.detail.value))
const demo = createMotion(host, 'toggle', { language: 'zh-Hans', speed: 0.9 })
demo.configure({ bounce: 55, damping: 16 })
demo.replay()
// 移除容器或切换语言重新挂载前，调用 demo.destroy()
```

## 在本机调试动效

准备 Node.js 22.12 或更新版本和现代浏览器。在仓库根目录执行以下命令。

```sh
npm ci
npm run dev
```

打开 [127.0.0.1:4311](http://127.0.0.1:4311/)。服务仅监听本机，可用环境变量 `PORT` 修改端口。仅体验工作台时，直接运行 `node scripts/serve.mjs` 即可，无需安装开发依赖。工作台通过 HTTP 加载模块和 JSON 文件。

## 构建与测试

```sh
npm test
npm run build
npm run preview
```

构建会生成静态站点和 `dist/examples/` 下的 18 份英文示例。预览默认与开发服务器使用同一端口，可先停止开发服务或改变 `PORT`。部署时发布整个 `dist/`，并保证服务器用正确的 MIME 类型返回 JavaScript 和 JSON 文件。

```sh
npm run test:browser
```

浏览器测试会重新构建站点，使用独立端口和全新的无头 Chrome 会话，验证自动选语、刷新记忆、小屏布局、鼠标与触屏手势、键盘、复制内容、下载文件和减少动态效果。测试还会编译并挂载 6 个组件 × 3 种格式 × 6 种语言的 108 个示例。复制测试会拦截写入，保护本机剪贴板。未安装 Google Chrome 时，可运行 `npx playwright install chromium`，再将浏览器测试的环境变量 `OM_BROWSER` 设为 `chromium`。

## 贡献新组件

构建和预览共用 [scripts/files.mjs](scripts/files.mjs) 中的文件清单。动效和翻译文件路径由目录索引生成，其他需要公开的新资源应明确加入清单。

在 `src/effects/` 中新增自包含的动效函数，在 `src/library.js` 与 `src/catalog.json` 注册，补齐六份翻译和 `tests/browser.mjs` 中的交互检查。导出器会读取预览使用的函数源码，请保留生成模块的未压缩版本。

[MIT 许可证](LICENSE) © 2026 OpenMotion contributors

---

[返回工具集](https://lttlin.github.io/zh/) · [图文指南](https://lttlin.github.io/zh/tools/bouncequill/)
