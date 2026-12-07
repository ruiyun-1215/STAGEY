import type * as THREE from 'three';

export interface PoolPerformanceSnapshot {
  enabled: boolean;
  fps: number | null;
  averageFrameTimeMs: number | null;
  p95FrameTimeMs: number | null;
  renderCalls: number;
  renderTriangles: number;
  geometries: number;
  textures: number;
  canvas: {
    pixelWidth: number;
    pixelHeight: number;
    cssWidth: number;
    cssHeight: number;
    pixelRatio: number;
  };
  active: boolean;
  hidden: boolean;
  paused: boolean;
  rafRunning: boolean;
}

export interface PoolPerformanceConsoleApi {
  enable(): void;
  disable(): void;
  read(): PoolPerformanceSnapshot;
}

declare global {
  interface Window {
    stageyPoolPerf?: PoolPerformanceConsoleApi;
  }
}

interface PoolLifecycleState {
  active: boolean;
  hidden: boolean;
  paused: boolean;
  rafRunning: boolean;
}

export class PoolPerformanceDiagnostics {
  private enabled = false;
  private measuring = false;
  private lastFrameTime: number | null = null;
  private readonly frameIntervals: number[] = [];
  private lastRenderCalls = 0;
  private lastRenderTriangles = 0;
  private lastGeometries = 0;
  private lastTextures = 0;

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    private readonly canvas: HTMLCanvasElement,
    private readonly getLifecycleState: () => PoolLifecycleState
  ) {}

  enable() {
    this.enabled = true;
    this.frameIntervals.length = 0;
    this.lastFrameTime = null;
    this.renderer.info.autoReset = false;
    this.renderer.info.reset();
  }

  disable() {
    this.enabled = false;
    this.measuring = false;
    this.renderer.info.autoReset = true;
    this.renderer.info.reset();
  }

  beginFrame(time: number, animationFrame: boolean) {
    if (!this.enabled || this.measuring) return false;
    this.measuring = true;
    if (animationFrame) {
      if (this.lastFrameTime !== null) {
        this.frameIntervals.push(time - this.lastFrameTime);
        if (this.frameIntervals.length > 300) this.frameIntervals.shift();
      }
      this.lastFrameTime = time;
    }
    this.renderer.info.reset();
    return true;
  }

  endFrame(ownsMeasurement: boolean) {
    if (!ownsMeasurement) return;
    const info = this.renderer.info;
    this.lastRenderCalls = info.render.calls;
    this.lastRenderTriangles = info.render.triangles;
    this.lastGeometries = info.memory.geometries;
    this.lastTextures = info.memory.textures;
    this.measuring = false;
  }

  read(): PoolPerformanceSnapshot {
    const intervals = [...this.frameIntervals].sort((a, b) => a - b);
    const average = intervals.length
      ? this.frameIntervals.reduce((sum, interval) => sum + interval, 0) / intervals.length
      : null;
    const p95 = intervals.length
      ? intervals[Math.ceil(intervals.length * 0.95) - 1]
      : null;
    const bounds = this.canvas.getBoundingClientRect();
    const lifecycle = this.getLifecycleState();

    return {
      enabled: this.enabled,
      fps: average && average > 0 ? 1000 / average : null,
      averageFrameTimeMs: average,
      p95FrameTimeMs: p95,
      renderCalls: this.lastRenderCalls,
      renderTriangles: this.lastRenderTriangles,
      geometries: this.lastGeometries,
      textures: this.lastTextures,
      canvas: {
        pixelWidth: this.canvas.width,
        pixelHeight: this.canvas.height,
        cssWidth: bounds.width,
        cssHeight: bounds.height,
        pixelRatio: this.renderer.getPixelRatio(),
      },
      ...lifecycle,
    };
  }
}
