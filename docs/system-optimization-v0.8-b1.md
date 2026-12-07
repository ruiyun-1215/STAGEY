# STAGEY V0.8-B1 — Pool Rendering Lifecycle and Transition Stability

## Scope

- Keep the homepage pool mounted in the existing application shell. Its `PoolScene` and `WaterApp` are not keyed by route or member, and the existing Canvas is reused when returning from feature pages.
- Replace the pool's geometry-matching transition with a short opacity-only fade. The transition no longer scales the WebGL canvas or observes layout solely to animate its former scale/position approximation.
- In embedded mode, start the render loop only after initialization and a finite, non-zero host size are available. On activation or document visibility restoration, update the camera projection, WebGL canvas, and offscreen renderer targets from the current host bounds before resuming the loop.
- Stop and cancel the embedded pool's animation frame while inactive or while the document is hidden. Guard rendering, prevent duplicate RAF scheduling, and clean up visibility listeners, observers, and scheduled frames on disposal.
- Leave the standalone `pool.html` lifecycle path, scene quality, pool interaction features, routes, business data, and LocalStorage keys unchanged.

## Technical reasons

The previous transition applied independent `scaleX` and `scaleY` values derived from two differently shaped containers. This distorted the pool during navigation and animated a CSS-scaled WebGL canvas. The replacement fades the destination without changing its aspect ratio.

The embedded animation callback previously scheduled another frame even when its pool was inactive or the document was hidden; it also continued the loop while the host had no usable layout size. The lifecycle now has a single nullable RAF handle and starts only after rendering is ready and the visible host has usable dimensions. `ResizeObserver` and `visibilitychange` both route through the same resize/resume checks. The unchanged standalone page does not register the embedded visibility handler or use its active-host gating.

## Known limitations

- A browser/manual visual run has not been performed as part of this change. The manual checks below remain necessary.
- The fade is intentionally not a shared-element morph; the mini navigation and homepage pool have different layouts, so only opacity is animated.
- A browser that permanently loses its WebGL context still requires the existing pool reload/error flow.
- Resizing render targets and drawing happen when a valid size is applied; this does not change rendering quality or reduce scene detail.
- `npm.cmd run build` and `git diff --check` passed. Vite continues to report its existing large-chunk warning; the warning threshold was not changed.

## Manual acceptance

1. Open the homepage, wait for the pool to render, and note the canvas element. Navigate to a feature page and back; confirm the same canvas remains mounted and the pool fades in without stretching.
2. Switch demo members on both the homepage and a feature page. Confirm the pool is not recreated, member/order/ticket data still appears as before, and existing LocalStorage entries remain intact.
3. Resize across desktop/mobile breakpoints while on the homepage. Confirm the pool remains correctly framed and does not render into a zero-size or distorted viewport.
4. While on a feature page, switch browser tabs away and back, then return to the homepage. Confirm the pool resumes with the correct aspect and no duplicate or continuously running hidden animation loop (inspect the browser Performance panel if needed).
5. Navigate rapidly between the homepage and several feature pages. Confirm no stale animation, stretched canvas, duplicate loop, or disposed-canvas error appears.
6. With `prefers-reduced-motion: reduce` enabled, navigate home and confirm the pool transition is not animated.
7. Verify spacebar pause, pointer-created water ripples, floating toys, all six feature entries, and day/night mode.
8. Open the original `pool.html` test page and confirm its existing controls, rendering, and interaction behavior are unchanged.
