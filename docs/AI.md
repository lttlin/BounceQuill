# OpenMotion integration guide for assistants

Use the files in this repository as the source of truth. No hosted API, API key or package installation is needed to generate a file with Node.js 22.12+.

1. Read `src/catalog.json`. Match an interaction by `id`, `tags` or its localized title. Resolve `title`, `description` and `hint` against `src/locales/<language>.json`, falling back to `en.json`.
2. Choose `html`, `react` or `vue` based on the target project. Choose `language` from `controls.language.enum`. The CLI defaults to English. Pass only keys listed in `controls`.
3. Generate the complete file. Keep the MIT notice. Check the destination before redirecting output to avoid overwriting a user's file.
4. Mount the result in the target environment. Test one primary input and one keyboard path, then repeat with reduced motion enabled. Attach application behavior to the event described below.

```sh
node scripts/export.mjs swipe html '{"language":"en","speed":1.1}' > SwipeStack.html
node scripts/export.mjs confirm react '{"color":"#5462ea","language":"ko"}' > SaveFeedback.jsx
node scripts/export.mjs layout vue '{"damping":20,"language":"es"}' > LayoutShift.vue
```

For programmatic generation, use the original ESM files without minification. This avoids shell quoting when accepting parameters from another program.

```js
import { generate } from './src/library.js'
import { writeFile } from 'node:fs/promises'

const source = generate('toggle', 'react', { language: 'zh-Hans', bounce: 32 })
await writeFile('DragSwitch.jsx', source, { flag: 'wx' })
```

## Runtime contract

- `createMotion(div, id, options)` creates one open shadow root inside a dedicated host. Subscribe to `openmotion:change` on the host or an ancestor. The event bubbles and `event.detail.value` follows the component's `eventValue` in the index.
- The switch and bookmark examples are local UI demonstrations. A host app handles persistence, permissions and network requests.
- `instance.replay()` invokes the next action. `instance.configure({ speed, bounce, damping, color, reduce })` can update a subset of settings. A new language needs a fresh mount. Call `instance.destroy()` before reusing or removing the host.
- `speed` scales elapsed time, `bounce` increases spring stiffness, and `damping` controls decay. Pass a six-digit CSS hex color. `reduce: true` skips interpolation. System reduced motion always takes precedence.
- React exports are client components using a ref and effect. Vue exports use `<script setup>`. Both wrap the same DOM implementation and manage teardown. Only HTML exports run by themselves in a browser.
- Use `<DragSwitch onValueChange={setEnabled} />` in React or `<DragSwitch @value-change="setEnabled" />` in Vue. Both handlers receive the value directly. Use one event surface per action to avoid duplicate handling. The DOM event continues to bubble.
- Treat illustration and translation files as trusted code. Avoid interpolating untrusted strings into the template markup.

## Verification

Run `npm ci`, `npm test` and `npm run test:browser` from the repository root. Chrome is the default browser. With Playwright Chromium installed, set `OM_BROWSER=chromium`. The test build writes to `dist/` and does not change source files.
