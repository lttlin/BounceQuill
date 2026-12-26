# BounceQuill

[简体中文](README.zh-CN.md) · [Component index](src/catalog.json) · [Guide for AI assistants](docs/AI.md)

**[Try the swipe stack ↗](https://lttlin.github.io/BounceQuill/#swipe)**

## How much bounce is too much?

Drag a card a short distance and let go. Pin the default curve, turn **Damping** down from 19 to 12 and try again. The spring now travels 31.1% past its target instead of 12.5%, and takes 639 ms to settle instead of 339 ms.

When the motion feels right, copy a component or share the preset in the URL. Existing integrations can keep listening for `openmotion:change`.

![BounceQuill showing the Swipe Stack interaction, its preview and spring settings](docs/workbench.png)

<details>
<summary>View the worked example</summary>

![A named Drag Switch preset with speed, bounce, damping and color controls](docs/practice.png)

</details>

## Choose an interaction

| ID | Example | Try it |
| --- | --- | --- |
| `swipe` | Swipe Stack | Drag a landscape left or right, click or press ← / →. A short drag springs back. |
| `expand` | Shared Expand | Open the trail card with Enter or Space. Escape closes it. |
| `toggle` | Drag Switch | Drag past the midpoint or set a side with ← / →. |
| `confirm` | Save Feedback | Save and undo a bookmark. The button only changes local state. |
| `layout` | Layout Shift | Switch between a grid and a list while keeping each item in place in the DOM. |
| [`panel`](http://127.0.0.1:4311/#panel) | Spring Panel | Click the header or use Enter or Space. Tab to Trail notes to change the content height. Escape closes the panel and returns focus to its header. |

Press **Ctrl/Cmd + K** to search by ID, tag or localized title. Each example has a hash URL such as [#toggle](http://127.0.0.1:4311/#toggle). Replay triggers the next transition. Speed, elasticity, damping and color are shared across examples. The graph shows a spring step response over 0.94 seconds. Reduced motion settles transitions immediately and also follows the device preference.

The language menu supports English, 简体中文, 繁體中文, 日本語, 한국어 and Español. A manual choice is saved in local storage. Otherwise the workbench tries each browser language in order, including Chinese script and region variants. English is the fallback. Translation files live in [src/locales](src/locales).

Select **Follow browser** to clear just the language preference. Changes to the browser language then apply to the workbench and the exported labels, with your motion settings preserved.

## Compare spring curves

Choose **Pin curve** under the graph. Focus moves to Speed. Use the arrow keys or drag the sliders to compare your current settings (solid line) with the reference (dashed line). Both use the same 0.94-second window and vertical scale. Pins mark the reference numbers beside each slider. An equals sign appears when all three values match.

Open **0–940 ms** under the graph for a guide to both readings.

- **Overshoot** measures the largest excursion past the target during those 940 ms, as a percentage of the requested travel. On a 100 px move, 12% means 12 px beyond the target. **None** means the curve never went past the target in that window. A smaller positive excursion than 0.1% appears as `<0.1%`.
- **Settles ±2%** gives the elapsed time until the response stays within ±2% of the target. The calculation checks later rebounds beyond the right edge of the graph. `>940 ms` means the spring has yet to settle in the plotted window.

Each column uses the continuous spring model at its own speed. The readings remain available when reduced motion makes the preview instant. They describe one uninterrupted step, independent of the device frame rate or the distance you drag.

**Restore** applies the pinned speed, elasticity and damping, keeping your current color and reduced-motion setting. **Clear** removes the reference without changing the sliders. Use Tab to reach either button and Enter or Space to activate it.

The reference stays in memory across component and language changes, presets, Back, Forward and Reset. Reloading clears it. The preview, shared presets and HTML, React and Vue exports always use the current settings.

## Save a preset in this browser

Open **My presets** beside **Copy code**. On narrow screens, use the bookmark icon. Name the current interaction and choose **Save** or press Enter. Try the Drag Switch preset below, save it as “Soft landing”, then switch to Spring Panel. Open **My presets** and choose **Apply** to return to Drag Switch at 1.15× speed, 60% elasticity and 18 damping.

Each entry shows its component and settings. **Rename** keeps those values. **Remove** asks for confirmation, with **Cancel** focused first. Escape cancels an edit or removal, then closes the list. You can keep up to 100 presets with unique names of up to 48 characters. Saving the same settings under another name creates a separate entry.

The list stays in this browser’s storage for this site. Each record contains only a name and the validated preset fragment described below. Applying a preset keeps your language, export format, pinned curve and system motion preference. The reduced-motion switch stores your own choice, even when the system forces reduced motion. Names stay out of shared links and exported files.

Invalid entries are skipped. If storage is blocked or full, the dialog warns you that changes last only for this page. Reloading drops those changes. Copy a share fragment to keep the settings elsewhere.

## Share a preset

Open the arrow next to **Copy code** and choose **Share preset**. Copy the fragment below or paste a new one and choose **Apply**. The fragment also works after the address of any running BounceQuill workbench. Change a setting to update an opened preset in your address bar, then bookmark it.

~~~text
#toggle?v=1&speed=1.15&bounce=60&damping=18&color=7658eb&reduce=0
~~~

The fragment includes just the component ID, speed, elasticity, damping, color and reduced-motion switch. No host, path, page query or language is copied. The recipient keeps their language and system motion preferences. Unknown components, extra fields and values outside the controls are rejected.

## Take the code with you

Open **Code** to choose the file type and download or copy it. The split button can also copy any format directly. Exports include the selected settings, language, artwork when needed, and MIT notice. Each starts in its initial state.

- Open the exported `.html` directly, even offline.
- Import the default export of a `.jsx` file in a React application with JSX support.
- Import the `.vue` file in a Vue 3 application with single-file component support.

React and Vue examples mount the same accessible DOM component into a shadow root and clean it up on unmount. They only import their respective framework. Use a current browser with Shadow DOM, Pointer Events, container units and CSS `color-mix()`. Spring Panel also uses `ResizeObserver` and `inert`. The workbench uses JSON import attributes. The demos use inline styles and scripts, so adapt them if your app enforces a strict content security policy.

### Handle changes in your app

Pass a handler to the exported component to receive the new value directly.

~~~jsx
<DragSwitch onValueChange={setEnabled} />
~~~

~~~vue
<DragSwitch @value-change="setEnabled" />
~~~

The switch, expanding card, bookmark and panel send booleans. The deck sends its zero-based card index. The layout control sends `grid` or `list`. Callbacks observe changes and leave interaction state inside each instance. The original bubbling `openmotion:change` event is also available on the host, with the same value in `event.detail.value`. Subscribe once per action.

### Adapt Spring Panel

Replace the sample itinerary inside `.content` with your own markup. Keep the inner wrapper so the panel can measure changes as text wraps or items arrive. The outer button starts collapsed and emits `true` on opening and `false` on closing. Reversing the spring starts from the visible height. Resizing and opening the nested notes leave the outer state unchanged.

### Generate a file or embed the runtime

```sh
node scripts/export.mjs panel html '{"color":"#7658eb","bounce":55}' > SpringPanel.html
node scripts/export.mjs toggle react '{"language":"es","color":"#6454eb"}' > DragSwitch.jsx
node scripts/export.mjs expand vue '{"speed":0.85}' > SharedExpand.vue
node scripts/export.mjs swipe html '{"language":"zh-Hant"}' > SwipeStack.html
```

For a browser module, provide a dedicated empty `div` with `id="demo"` and keep the `src` directory structure.

```js
import { createMotion } from './src/library.js'

const host = document.querySelector('#demo')
host.addEventListener('openmotion:change', event => console.log(event.detail.value))
const demo = createMotion(host, 'toggle', { language: 'ja', speed: 0.9 })
demo.configure({ bounce: 55, damping: 16 })
demo.replay()
// Call demo.destroy() before discarding the host or remounting in a new language.
```

## Run the motion workbench

Use Node.js 22.12+ and a current browser. Run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open [127.0.0.1:4311](http://127.0.0.1:4311/). Set `PORT` to change the port. The development server binds to loopback. For a quick start without dev dependencies, `node scripts/serve.mjs` also works. Serve the workbench over HTTP so the browser can import its modules and JSON files.

## Build and verify

```sh
npm test
npm run build
npm run preview
```

The build emits a static site and 18 English examples in `dist/examples/`. Preview uses the same port as development, so stop the dev server first or change `PORT`. Deploy the contents of `dist/` with standard JavaScript and JSON MIME types.

```sh
npm run test:browser
```

The browser suite builds the site, runs it on an isolated port and launches a fresh headless Chrome session. It checks language detection, narrow screens, gestures, keyboard input, copy payloads, downloads and reduced motion. It also mounts all 108 combinations of component, format and language with the real React and Vue compilers. Clipboard writes are intercepted. If you do not have Google Chrome, run `npx playwright install chromium` and set `OM_BROWSER=chromium` for the browser test.

## Contribute

The static build and preview use the same list in [scripts/files.mjs](scripts/files.mjs). Catalog entries supply the effect and translation paths. Register any new public assets explicitly.

Add a self-contained effect in `src/effects/`, register it in `src/library.js` and `src/catalog.json` and supply all six translations. Extend the interaction checks in `tests/browser.mjs`. Keep generator modules unminified because exports reuse the source of the same functions that run in the preview.

[MIT](LICENSE) © 2026 OpenMotion contributors

---

[Field guide](https://lttlin.github.io/tools/bouncequill/) · [Other projects](https://lttlin.github.io/)
