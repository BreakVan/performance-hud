# Performance HUD

A small, on-demand performance monitor for desktop Opera. Click the extension icon or press **Alt+Shift+H** on a regular web page. Repeat to close. The overlay lasts for the current document. Use the crosshair to move between corners, the minus button to shrink to a single FPS reading, or × to stop monitoring.

**[Download the installable ZIP](https://github.com/BreakVan/performance-hud/raw/main/Performance-HUD-1.0.0.zip)**

## Installation

Extract the ZIP to a permanent directory. In opera://extensions enable developer mode, choose Load unpacked and select the folder containing manifest.json. If using the source repository, select the extension folder. If the shortcut is taken, use the toolbar icon. Browser settings and protected pages cannot be monitored.

**Русский** · Нажмите значок расширения или Alt+Shift+H на странице сайта. Кнопка ⌖ меняет угол, − сворачивает панель, × останавливает измерения.

**Беларуская** · Націсніце значок пашырэння або Alt+Shift+H на старонцы сайта. Кнопка ⌖ змяняе вугал, − згортвае панэль, × спыняе вымярэнні.

## Reading the numbers

| Metric | What it measures |
| --- | --- |
| FPS | Animation callbacks per second in the visible document. The chart keeps 30 samples. This is a proxy for visual smoothness, not a GPU, video or game counter. |
| Page load | Time from navigation start to the end of the load event. |
| First byte | Navigation responseStart, including time spent before the request. |
| FCP | First contentful paint. |
| Resources | Resource Timing entries reported for the main frame, excluding the navigation itself. |
| Reported transfer | Reported transferSize of the document and observed resources. Cached or cross-origin entries can show zero. |
| Long tasks | Count and longest duration of long tasks reported by the browser. |

Timing buffers can omit older events. A dash means no reading yet or no API support. The FPS loop pauses in hidden tabs. Like any live measurement, monitoring adds some overhead. A single-page app can change its view without starting a new navigation.

## Privacy and permissions

Only activeTab and scripting are requested. The toolbar action runs the local script in the selected tab. No analytics, storage, external requests or permanent site access. The panel does not modify site requests. It adds a fixed overlay with a closed shadow root. Close it to disconnect observers and cancel animation callbacks.

## Development

No build step or runtime dependencies. Run **node --test tests/hud.test.cjs** with Node 24. The suite uses a simulated page and browser APIs. For manual checks, serve the repository locally and open tests/lab.html in a browser. The lab embeds the panel directly. Click the test button to block the main thread for 180 ms and check the long task count. For extension integration testing, activate the installed extension on a separate ordinary site.

To package in PowerShell, run **Compress-Archive -Path extension/* -DestinationPath Performance-HUD.zip** from the repository root.
