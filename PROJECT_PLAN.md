# Embedded Mobile Emulators — VSCode Extension (Project Plan)

A free, open-source VSCode extension that embeds Android emulators and iOS simulators inside the editor as interactive webview panels — feature-parity goal with `gfrnr.docked-android-ios-emulator`, but without the paywall.

---

## 1. Goals & Non-Goals

### Goals
- Embed running Android emulators and iOS simulators inside VSCode webview panels (no separate OS window).
- Forward all user input from the webview to the device: taps, drags/swipes, hardware keys, text input, mouse wheel scroll.
- Sidebar tree view to list, start, stop, and dock devices.
- Workable on macOS for both Android + iOS; Linux/Windows for Android only.
- Clean Architecture: domain logic free of VSCode/Node coupling, swappable streaming backends.
- MIT license, no telemetry, no auth gate.

### Non-Goals (v1)
- Recording / screen-capture export.
- Multi-touch gestures (pinch/rotate). Single pointer only.
- Real-device support (only emulators/simulators). Real devices come in v2.
- Windows iOS support — Apple does not allow it.

---

## 2. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│ VSCode Extension Host (Node.js)                             │
│                                                             │
│  ┌────────────────┐   ┌─────────────────┐   ┌────────────┐  │
│  │  presentation  │──▶│     domain      │◀──│    data    │  │
│  │ (VSCode glue)  │   │  (pure logic)   │   │ (adapters) │  │
│  └────────────────┘   └─────────────────┘   └────────────┘  │
│         │                                          │        │
│         │ postMessage (JSON)                       │        │
│         ▼                                          ▼        │
│  ┌────────────────┐                       ┌──────────────┐  │
│  │  Webview Panel │                       │ child_proc:  │  │
│  │  (HTML/TS/JS)  │                       │ adb, emulator│  │
│  │  - canvas/video│                       │ xcrun, idb,  │  │
│  │  - input layer │                       │ scrcpy,...   │  │
│  └────────────────┘                       └──────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

- **presentation/**: VSCode API surface — commands, TreeDataProvider, WebviewPanel lifecycle.
- **domain/**: entities (`Device`, `Frame`, `InputEvent`), repository interfaces, use cases (`ListDevices`, `StartDevice`, `StreamDevice`, `SendInput`). Pure TS, no `vscode` or `node:*` imports.
- **data/**: concrete repositories per platform (`AndroidEmulatorRepository`, `IOSSimulatorRepository`) and per streaming backend (`ScreencapStreamer`, `ScrcpyStreamer`, `IdbStreamer`, `NativeMacStreamer`).
- **webview/**: a small TS app bundled with esbuild, runs inside the VSCode webview. Receives frames + sends input events via `postMessage`.

---

## 3. Folder Structure

```
docked-emulators/
├── package.json                  # extension manifest
├── tsconfig.json
├── esbuild.config.mjs
├── .vscode/
│   └── launch.json               # F5 debug profile
├── media/                        # icons, css
├── src/
│   ├── extension.ts              # activate()/deactivate() entry
│   ├── di/
│   │   └── container.ts          # manual DI (no framework)
│   ├── domain/
│   │   ├── entities/
│   │   │   ├── device.ts         # Device, DeviceKind, DeviceState
│   │   │   ├── frame.ts          # Frame { width, height, data, format }
│   │   │   └── input_event.ts    # tap | swipe | key | text | scroll
│   │   ├── repositories/
│   │   │   ├── device_repository.ts
│   │   │   └── streaming_repository.ts
│   │   └── usecases/
│   │       ├── list_devices.ts
│   │       ├── start_device.ts
│   │       ├── stop_device.ts
│   │       ├── stream_device.ts
│   │       └── send_input.ts
│   ├── data/
│   │   ├── android/
│   │   │   ├── android_device_repository.ts
│   │   │   ├── adb_client.ts
│   │   │   ├── screencap_streamer.ts      # Phase 2 MVP
│   │   │   └── scrcpy_streamer.ts         # Phase 3
│   │   ├── ios/
│   │   │   ├── ios_device_repository.ts
│   │   │   ├── simctl_client.ts
│   │   │   ├── idb_streamer.ts            # Phase 4 primary
│   │   │   └── native_mac_streamer.ts     # Phase 4 fallback (Swift helper)
│   │   └── shared/
│   │       ├── process_runner.ts          # child_process wrapper
│   │       └── logger.ts
│   ├── presentation/
│   │   ├── commands/
│   │   │   ├── start_command.ts
│   │   │   ├── stop_command.ts
│   │   │   └── dock_command.ts
│   │   ├── tree/
│   │   │   └── devices_tree_provider.ts
│   │   └── panels/
│   │       └── device_panel.ts            # WebviewPanel manager
│   └── webview/                           # bundled separately by esbuild
│       ├── index.html
│       ├── main.ts                        # entry, sets up canvas + input
│       ├── render/
│       │   ├── canvas_renderer.ts         # PNG/JPEG frames
│       │   └── video_renderer.ts          # WebCodecs H.264
│       ├── input/
│       │   └── input_bridge.ts            # mouse/keyboard → postMessage
│       └── bridge/
│           └── vscode_api.ts              # acquireVsCodeApi wrapper
├── helpers/
│   └── macos-capture/                     # Phase 4 only, Swift Package
│       └── Sources/MacosCapture/main.swift
└── README.md
```

---

## 4. Phased Delivery

Each phase ends with a working, demoable extension. Don't start Phase N+1 until N is green.

### Phase 0 — Scaffolding (½ day)

**Deliverable**: empty extension that activates, shows a sidebar view container, no crashes.

**Tasks**:
1. `npm create @vscode/vsce` (or `yo code` if preferred) → TypeScript, esbuild bundler.
2. Configure `tsconfig.json` strict mode, `"target": "ES2022"`, `"module": "Node16"`.
3. `package.json` `contributes`:
   - `viewsContainers.activitybar` with id `dockedEmulators`, icon `media/icon.svg`.
   - `views` under that container: `dockedEmulators.devices` (tree view).
   - Activation events: `onView:dockedEmulators.devices`.
4. Stub `DevicesTreeProvider` that returns one fake device so the tree renders.
5. Add F5 launch config that opens an Extension Development Host.

**Acceptance**: install + run → icon appears in activity bar → click it → tree view shows the fake device.

---

### Phase 1 — Device Discovery & Lifecycle (1–2 days)

**Deliverable**: real list of installed AVDs and iOS simulators, with working start/stop buttons (still in their own OS window).

**Domain**:
```ts
// domain/entities/device.ts
export type DeviceKind = 'android' | 'ios';
export type DeviceState = 'stopped' | 'starting' | 'running' | 'error';

export interface Device {
  id: string;          // AVD name for Android, UDID for iOS
  name: string;        // human-readable
  kind: DeviceKind;
  state: DeviceState;
  apiLevel?: number;
  runtime?: string;    // iOS runtime version
}
```

**Data — Android** (`adb_client.ts`, `android_device_repository.ts`):
- List AVDs: `emulator -list-avds` (one per line).
- Detect running: `adb devices -l` → match `emulator-NNNN` serials.
- Start: spawn `emulator -avd <name> -netdelay none -netspeed full` detached.
  - Critical flags for streaming later: also pass `-grpc 8554` (gRPC, future), and `-no-snapshot-save` for predictability.
- Stop: `adb -s <serial> emu kill`.

**Data — iOS** (`simctl_client.ts`, `ios_device_repository.ts`):
- List devices: `xcrun simctl list -j devices available` → parse JSON.
- Detect running: same JSON has `"state": "Booted"`.
- Start: `xcrun simctl boot <udid>` then `open -a Simulator` (boots the visual app).
- Stop: `xcrun simctl shutdown <udid>`.

**Presentation**:
- TreeDataProvider with two groups: `Android` and `iOS`.
- Each device node has inline action buttons (start ▶, stop ■, dock 🪟).
- Refresh on `onDidChange` + manual refresh command.

**Acceptance**: tree shows real devices; clicking start boots the emulator in its own window; clicking stop kills it cleanly.

---

### Phase 2 — Android Embedding (MVP) (3–4 days)

**Deliverable**: clicking "dock" on a running Android emulator opens a webview panel showing the device screen, ~15 fps, with working tap/swipe/keyboard input.

**Strategy**: dumb-but-portable. Poll `adb exec-out screencap -p` continuously, push PNG bytes to webview, render on `<canvas>`. Latency ~150–250ms — fine for MVP, replaced in Phase 3.

**Streaming pipeline** (`screencap_streamer.ts`):
```ts
// Pseudocode
async function* streamFrames(serial: string, fps = 15): AsyncIterable<Frame> {
  const interval = 1000 / fps;
  while (!cancelled) {
    const t0 = Date.now();
    const png = await adb.execOut(serial, 'screencap -p');  // Buffer
    yield { format: 'png', data: png, width, height };
    const elapsed = Date.now() - t0;
    await sleep(Math.max(0, interval - elapsed));
  }
}
```

**Why `exec-out` and not `exec`**: `exec-out` skips PTY line-ending conversion which would corrupt PNG bytes on some adb versions. Critical.

**Webview rendering** (`canvas_renderer.ts`):
- Receive frames via `window.addEventListener('message', ...)`.
- `const blob = new Blob([data], { type: 'image/png' })` → `createImageBitmap(blob)` → `ctx.drawImage(...)`.
- `createImageBitmap` is hardware-accelerated and non-blocking — never use `Image` + `onload` here.

**Input forwarding** (`input_bridge.ts` in webview → `send_input.ts` use case):

| Webview event | Extension action |
|---|---|
| `pointerdown` + `pointerup` (no move) | `adb shell input tap X Y` |
| `pointerdown` + move + `pointerup` | `adb shell input swipe X1 Y1 X2 Y2 DURATION` |
| `keydown` printable | buffer, flush on debounce → `adb shell input text "<escaped>"` |
| `keydown` Backspace | `adb shell input keyevent 67` |
| `keydown` Enter | `adb shell input keyevent 66` |
| `keydown` Arrow keys | keyevents 19/20/21/22 |
| `wheel` | `adb shell input swipe` synthetic |

**Coordinate translation**:
- Webview gets `clientX/Y` relative to canvas.
- Canvas is scaled to fit panel; multiply by `device.width / canvas.clientWidth`.
- Round to int before sending to adb (adb input rejects floats).

**IPC message protocol** (use a discriminated union both sides):
```ts
type ExtToWebview =
  | { type: 'frame'; data: Uint8Array; format: 'png' | 'jpeg' | 'h264' }
  | { type: 'meta'; deviceWidth: number; deviceHeight: number }
  | { type: 'error'; message: string };

type WebviewToExt =
  | { type: 'tap'; x: number; y: number }
  | { type: 'swipe'; x1: number; y1: number; x2: number; y2: number; durationMs: number }
  | { type: 'key'; keycode: number }
  | { type: 'text'; text: string }
  | { type: 'ready' };
```

**Acceptance**:
- Open docked panel → see live screen.
- Tap a button on screen → app reacts.
- Drag in any app → scrolls.
- Type in a text field → text appears.
- Close panel → streamer stops, no orphan adb processes (`pgrep -f screencap` should be clean).

---

### Phase 3 — Android Streaming (Production) (4–6 days)

**Deliverable**: 30–60 fps near-real-time streaming, sub-100ms latency. Replace `screencap` polling with scrcpy-based H.264.

**Two viable approaches — pick one based on user setup**:

**Option A (recommended): bundle scrcpy-server.jar**
- scrcpy works by pushing `scrcpy-server-v2.x.jar` to the device, starting it as `app_process`, then forwarding a TCP socket via `adb forward tcp:<localport> localabstract:scrcpy`.
- The server streams a raw H.264 byte stream with a small header.
- Bundle the jar in `media/`. Pin a specific scrcpy version, document the SHA.
- Open the socket from the extension host, parse the header, forward NAL units to the webview.
- In the webview, decode H.264 with **WebCodecs `VideoDecoder`** (modern, non-deprecated, no MSE hacks). Render onto a `<canvas>` via `VideoFrame`.

**Option B: ws-scrcpy adapter**
- Use [ws-scrcpy](https://github.com/NetrisTV/ws-scrcpy) as a library; it already exposes a WebSocket layer over scrcpy.
- More dependencies but less code to maintain.

**WebCodecs decode sketch**:
```ts
const decoder = new VideoDecoder({
  output: (frame) => { renderer.draw(frame); frame.close(); },
  error: (e) => log.error(e),
});
decoder.configure({ codec: 'avc1.42E01E', optimizeForLatency: true });
// On each NAL unit:
decoder.decode(new EncodedVideoChunk({
  type: chunk.isKeyFrame ? 'key' : 'delta',
  timestamp: pts,
  data: nalBytes,
}));
```

**Input via scrcpy server's control socket**: scrcpy supports input forwarding through the same connection. Use its binary protocol (well documented in the scrcpy repo) instead of `adb shell input` — far lower latency.

**Acceptance**: open docked panel → smooth 60fps scroll in any app, no perceptible input lag.

---

### Phase 4 — iOS Embedding (4–7 days)

**Deliverable**: same docked experience for iOS Simulator with tap/swipe/keyboard.

This is the hard one. Apple doesn't ship a streaming API for the Simulator. Two layered strategies — try idb first, fall back to native helper.

**Strategy A — `idb` (Meta's iOS Development Bridge), preferred**:
- Detect: `which idb_companion && which idb`.
- Boot companion: `idb_companion --udid <udid>` (one per simulator).
- Video stream: `idb video-stream --udid <udid> --fps 30 --format h264 -` → stdout. Pipe straight into the same WebCodecs decoder used for Android Phase 3. **This is why Phase 3 comes first — the decoder is shared.**
- Input:
  - Tap: `idb ui tap --udid <udid> X Y`
  - Swipe: `idb ui swipe --udid <udid> X1 Y1 X2 Y2`
  - Text: `idb ui text --udid <udid> "<text>"`
  - Hardware key: `idb ui button --udid <udid> HOME` (and `SIRI`, `LOCK`, etc.)

If `idb` isn't installed, prompt the user with a one-click install command and fall back to Strategy B until they install it.

**Strategy B — native macOS helper (fallback)**:
- Small Swift binary `helpers/macos-capture/`, built with SwiftPM, output checked into `media/bin/macos-capture`.
- For display: use **`ScreenCaptureKit`** (macOS 12.3+, modern, replaces deprecated `CGDisplayStream`). Capture only the Simulator.app window for the target UDID. Pipe encoded H.264 via stdout.
  - Use `SCStreamConfiguration` + `SCStream` with a filter that includes only the matching `SCWindow`.
- For input: post `CGEvent` mouse + keyboard events targeted at the Simulator window's screen rect. Requires the user grant Accessibility permission to VSCode (one-time prompt).
- The extension spawns this helper as a child process and talks to it over stdio JSON-RPC.

**Coordinate translation for iOS**:
- Simulator window contains: window chrome + device bezel + device screen.
- Helper needs to report the device-screen rect within the window (or just within the captured frame).
- Webview translates pointer events into device-screen coordinates as before.

**Acceptance**: iOS section of the tree behaves identically to Android section. Same panel UI, same input behavior.

---

### Phase 5 — Polish & Settings (2–3 days)

- Workspace settings:
  - `dockedEmulators.android.fps` (default 30)
  - `dockedEmulators.android.bitrate` (default 8 Mbps)
  - `dockedEmulators.android.streamingBackend` (`scrcpy` | `screencap`)
  - `dockedEmulators.ios.preferIdb` (default true)
  - `dockedEmulators.scaling` (`fit` | `actual` | percentage)
- Persist last-docked devices, reopen on next session.
- Multi-device docking (multiple panels side by side).
- Status bar item showing active device.
- Keyboard passthrough mode toggle (so Cmd+S in webview doesn't get eaten by VSCode).
- Right-click context menu in webview: rotate, screenshot, paste from clipboard.

---

## 5. Cross-Cutting Concerns

### 5.1 Process Lifecycle (critical, easy to mess up)

- Track every spawned child process in a `ProcessRegistry`.
- On `deactivate()`, kill all of them with SIGTERM, then SIGKILL after 2s grace.
- On webview panel `onDidDispose`, stop only that panel's streamer — not the emulator itself unless user explicitly stopped it.
- Test: open + close panel 50 times in a row → no leaked adb / ffmpeg / idb processes.

### 5.2 Error Surfaces

- Show a small banner inside the webview (not a vscode notification) for stream errors with a retry button.
- `vscode.window.showErrorMessage` only for setup failures (no adb, no Xcode, etc.).

### 5.3 Logging

- Single `OutputChannel`: "Docked Emulators".
- Log levels via setting `dockedEmulators.logLevel`.
- Never log full frame payloads.

### 5.4 Testing

- Unit-test domain use cases with fake repositories — no VSCode imports needed, runs in plain Node.
- Integration tests with `@vscode/test-electron` for tree + commands.
- Manual test matrix per phase (script it in `scripts/manual-test.sh`).

### 5.5 Build & Distribution

- `esbuild` for both extension host and webview bundles.
- `vsce package` produces a `.vsix`.
- CI: GitHub Actions, lint + typecheck + unit tests on PR.
- Optional: publish to Open VSX (for VSCodium users) in addition to VS Marketplace.

---

## 6. Dependency List (target minimum)

Runtime:
- `vscode` (peer)
- No native node modules in Phases 0–2.
- Phase 3: optional bundled `scrcpy-server.jar` (no npm package).
- Phase 4: optional bundled Swift helper binary.

Dev:
- `typescript`, `esbuild`, `@types/vscode`, `@types/node`
- `eslint`, `@typescript-eslint/*`, `prettier`
- `@vscode/test-electron`, `vitest` (unit tests for domain)
- `@vscode/vsce` (packaging)

Hard rule: no deprecated APIs. Specifically — do **not** use `CGDisplayStream`, `MediaSource` for H.264 in webview, or `vscode.window.createWebviewPanel`'s old `enableCommandUris: true` without CSP. Use `ScreenCaptureKit`, `WebCodecs`, and a strict CSP respectively.

---

## 7. Key Decisions to Make Before Starting

1. **License**: MIT recommended for max adoption.
2. **Naming**: e.g. `docked-emulators`, publisher id, marketplace category (`Debuggers`).
3. **Scrcpy bundling**: bundle the jar (~50KB) or require user to install scrcpy CLI? Bundling = zero-config; requiring = smaller package + always up to date. Recommend **bundle**.
4. **idb requirement for iOS**: hard require, or graceful fallback to native helper? Recommend **graceful fallback** so first-run works without external installs.

---

## 8. Suggested Implementation Order for Claude Code

Hand this plan to Claude Code one phase at a time. Do not let it implement multiple phases in one go — each phase has its own acceptance criteria and the Phase 3 streaming design depends on what we learn from Phase 2.

Recommended prompt template per phase:

> Implement Phase N from PROJECT_PLAN.md. Read the plan first. Follow the folder structure exactly. Stick to Clean Architecture: nothing in `domain/` may import from `vscode` or `node:*`. Use `_` (underscore) for private fields, prefer it over `final _` in Dart-style; here that maps to TS `private` + leading underscore on field names. After implementing, run `npm run lint && npm run typecheck && npm test` and report results. Do not move on to Phase N+1.

---

## 9. References

- VSCode Webview API: https://code.visualstudio.com/api/extension-guides/webview
- VSCode Tree View API: https://code.visualstudio.com/api/extension-guides/tree-view
- scrcpy protocol: https://github.com/Genymobile/scrcpy/blob/master/doc/develop.md
- Android emulator gRPC: https://github.com/google/android-emulator-container-scripts (proto files)
- idb: https://fbidb.io/
- WebCodecs (MDN): https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API
- ScreenCaptureKit: https://developer.apple.com/documentation/screencapturekit