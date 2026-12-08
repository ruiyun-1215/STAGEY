import * as THREE from 'three';
import { CameraController } from '../camera/CameraController';
import { Renderer } from '../Renderer';
import { NO_OBJECT, type SimulationObjectRegistry } from '../objects/SimulationObjectRegistry';
import { createSimulationObjects } from '../objects/CreateSimulationObjects';
import { Water } from '../Water';
import { InteractionController } from './InteractionController';
import { loadSceneAssets } from './LoadSceneAssets';
import { SimulationControls } from './SimulationControls';
import { FloatingToys } from '../stagey/scene/FloatingToys';
import { poolLayout, daylightOptics } from '../stagey/config/poolVisualPresets';
import { createPoolRim, createPoolTiles, createPoolDeck } from '../stagey/scene/PoolArchitecture';
import { PoolPerformanceDiagnostics, type PoolPerformanceConsoleApi } from './PoolPerformanceDiagnostics';

/**
 * Main application coordinator class.
 * Establishes the ThreeJS Canvas context, boots up the simulation loops,
 * sets up the interactive GUI control callbacks, and orchestrates the
 * sequential execution of updates and rendering passes on every frame.
 */
export class WaterApp {
  // Constants representing gravity pull vector
  private readonly gravity = new THREE.Vector3(0, -4, 0);
  private readonly cameraController = new CameraController();
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(45, 1, 0.01, 100);

  private webglRenderer!: THREE.WebGLRenderer;
  private renderer!: Renderer;
  private water!: Water;
  private objects!: SimulationObjectRegistry;
  private controls!: SimulationControls;
  private interaction!: InteractionController;
  private previousTime = performance.now();
  private disposed = false;
  private rim?: ReturnType<typeof createPoolRim>;
  private stageyTiles?: THREE.Texture;
  private deck?: ReturnType<typeof createPoolDeck>;
  private frame: number | null = null;
  private active = true;
  private renderReady = false;
  private performanceDiagnostics?: PoolPerformanceDiagnostics;
  private performanceConsoleApi?: PoolPerformanceConsoleApi;
  setActive(active: boolean) {
    const changed = this.active !== active;
    this.active = active;
    if (!active) {
      this.stopAnimation();
      this.simulationDebt = 0;
      this.toys?.setHover(-1);
      return;
    }
    if (this.renderReady && !this.disposed && (changed || this.frame === null)) {
      this.previousTime = performance.now();
      this.simulationDebt = 0;
      this.resize();
    }
  }
  private observer?: ResizeObserver;
  private lastWidth = 0;
  private lastHeight = 0;
  private visualTime = 0;
  private toys?: FloatingToys;
  private nightMix = 0;
  private themeFrom = 0;
  private themeTarget = 0;
  private themeStarted = 0;
  private themeDuration = 550;
  private readonly dayDeck = new THREE.Color(0xffffff);
  private readonly nightDeck = new THREE.Color(0x172b3c);
  private readonly dayRim = new THREE.Color(poolLayout.rim);
  private readonly nightRim = new THREE.Color(0x294457);
  private readonly dayClear = new THREE.Color(poolLayout.background);
  private readonly nightClear = new THREE.Color(0x172b3c);
  private readonly clearColor = new THREE.Color();
  private applyTheme(value: number) {
    if (!this.host || this.disposed || !this.deck || !this.rim || !this.interaction) return;
    this.nightMix = value;
    this.deck.material.color.copy(this.dayDeck).lerp(this.nightDeck, value);
    this.rim.material.color.copy(this.dayRim).lerp(this.nightRim, value);
    const material = this.renderer.getWaterMesh().material as THREE.ShaderMaterial;
    material.uniforms.nightMix.value = value;
  }
  setTheme(theme: 'day' | 'night') {
    this.themeTarget = theme === 'night' ? 1 : 0;
    if (!this.host || this.disposed || !this.deck || !this.rim || !this.interaction) return;
    this.themeFrom = this.nightMix;
    this.themeStarted = performance.now();
    this.themeDuration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 550;
    if (!this.themeDuration) {
      this.applyTheme(this.themeTarget);
      this.draw();
    } else {
      this.startAnimation();
    }
  }
  setToyHover(index: number) { this.toys?.setHover(index, this.controls?.paused ?? false); if (this.controls?.paused) this.draw(); }
  private advanceTheme(time: number) {
    if (!this.host || this.nightMix === this.themeTarget) return false;
    const t = this.themeDuration ? Math.min(1, Math.max(0, (time - this.themeStarted) / this.themeDuration)) : 1;
    this.applyTheme(t === 1 ? this.themeTarget : THREE.MathUtils.lerp(this.themeFrom, this.themeTarget, t * t * (3 - 2 * t)));
    return true;
  }
  private simulationDebt = 0;
  private assets?: Awaited<ReturnType<typeof loadSceneAssets>>;
  private readonly events = new AbortController();
  constructor(private readonly host?: HTMLElement, private readonly onError?: (error: unknown) => void, private readonly onToyPosition?: (i:number,x:number,y:number)=>void) {}

  /**
   * Initializes the application.
   * Loads scene assets (tile textures, sky cubemaps), instantiates the simulation engine,
   * configures GUI controls, sets up event listeners, and starts the render animation loop.
   */
  async init() {
    const container = this.host ?? document.getElementById('app')!;
    const loading = document.getElementById('loading')!;

    // Establish WebGL Context
    this.webglRenderer = new THREE.WebGLRenderer({ antialias: true });
    this.webglRenderer.setPixelRatio(this.host ? Math.min(window.devicePixelRatio, 1.0) : window.devicePixelRatio);
    this.webglRenderer.setClearColor(this.host ? poolLayout.background : 0x000000);
    container.appendChild(this.webglRenderer.domElement);
    if (import.meta.env.DEV) {
      this.performanceDiagnostics = new PoolPerformanceDiagnostics(
        this.webglRenderer,
        this.webglRenderer.domElement,
        () => ({
          active: this.active,
          hidden: document.hidden,
          paused: this.controls?.paused ?? false,
          rafRunning: this.frame !== null,
        })
      );
      const api: PoolPerformanceConsoleApi = {
        enable: () => this.performanceDiagnostics?.enable(),
        disable: () => this.performanceDiagnostics?.disable(),
        read: () => this.performanceDiagnostics!.read(),
      };
      this.performanceConsoleApi = api;
      window.stageyPoolPerf = api;
    }
    if (this.host) {
      this.webglRenderer.domElement.tabIndex = 0;
      this.webglRenderer.domElement.setAttribute('aria-label', '互動式泳池');
      this.webglRenderer.domElement.addEventListener('webglcontextlost', this.contextLost, { signal: this.events.signal });
    }

    // Load repeating tiles and sky cubemaps asynchronously
    const assets = await loadSceneAssets();
    if (this.disposed) { assets.tileTexture.dispose(); assets.cubemap.dispose(); return; }
    this.assets = assets;
    const { tileTexture, cubemap } = assets;

    // Instantiate core water simulation grid
    this.water = new Water(this.webglRenderer, !!this.host);
    // Instantiate graphics render passes manager
    if (this.host) {
      this.stageyTiles = createPoolTiles();
      this.stageyTiles.userData.stageyVisual = true;
    }
    this.renderer = new Renderer(this.webglRenderer, this.stageyTiles ?? tileTexture, cubemap);

    // Add rendering meshes to the main ThreeJS scene
    this.scene.add(
      this.renderer.getPoolMesh(),
      this.renderer.getWaterMesh(),
      this.renderer.getWaterMeshBack()
    );
    this.renderer.markWaterOpticsHidden();

    // Instantiate simulation obstacles (Cube, Sphere, Duck, TorusKnot)
    this.objects = createSimulationObjects(this.scene, this.renderer.objectRenderResources, !this.host);
    this.renderer.setWaterOptics(this.objects.optics);

    // Setup dat.GUI/lil-gui controller callbacks
    this.controls = new SimulationControls(this.objects.options, {
      onObjectChange: this.selectSimulationObject,
      onInstanceCountChange: (count) => {
        if (this.objects.active) {
          this.objects.active.instanceCount = count;
          this.objects.active.setEnabled(true, this.water);
          this.renderer.setWaterOptics(this.objects.optics);
          this.water.updateNormals(
            this.controls.poolShape === 'Box' ? 1.0 : this.controls.poolWidth,
            this.controls.poolShape === 'Box' ? 1.0 : this.controls.poolLength
          );
          this.renderer.updateCaustics(this.water);
          if (this.controls.paused) this.draw();
        }
      },
      onPausedChange: (paused) => {
        this.performanceDiagnostics?.resetFrameBaseline();
        if (paused) {
          this.draw();
          if (this.nightMix !== this.themeTarget) this.startAnimation();
          else this.stopAnimation();
        } else {
          this.previousTime = performance.now();
          this.simulationDebt = 0;
          this.startAnimation();
        }
      },
      onLightFollowsCameraChange: () => {
        if (this.controls.paused) this.draw();
      },
      onUpdateLightDirection: () => {
        this.cameraController.getLightDirection(this.renderer.lightDir);
        if (this.controls.paused) this.draw();
        else this.renderer.updateCaustics(this.water);
      },
      onPoolShapeChange: (shape) => {
        const poolWidth = shape === 'Box' ? 1.0 : this.controls.poolWidth;
        const poolHeight = shape === 'Box' ? 1.0 : this.controls.poolHeight;
        const poolLength = shape === 'Box' ? 1.0 : this.controls.poolLength;
        this.renderer.setPoolShape(
          shape,
          this.controls.cornerRadius,
          poolWidth,
          poolHeight,
          poolLength
        );
        if (this.objects.active) {
          const floor = this.objects.active.floorY(poolHeight);
          if (this.objects.active.position.y < floor) {
            this.objects.active.position.y = floor;
            this.objects.active.velocity.y = 0;
          }
          this.objects.active.moveBy(new THREE.Vector3(0, 0, 0), poolWidth, poolHeight, poolLength);
          this.objects.active.syncPreviousPosition();
        }
        if (this.controls.paused) this.draw();
      },
      onCornerRadiusChange: (radius) => {
        this.renderer.setPoolShape(
          this.controls.poolShape,
          radius,
          this.controls.poolWidth,
          this.controls.poolHeight,
          this.controls.poolLength
        );
        if (this.controls.paused) this.draw();
      },
      onPoolWidthChange: (width) => {
        const poolHeight = this.controls.poolShape === 'Box' ? 1.0 : this.controls.poolHeight;
        const poolLength = this.controls.poolShape === 'Box' ? 1.0 : this.controls.poolLength;
        this.renderer.setPoolShape(
          this.controls.poolShape,
          this.controls.cornerRadius,
          width,
          poolHeight,
          poolLength
        );
        if (this.objects.active) {
          this.objects.active.moveBy(new THREE.Vector3(0, 0, 0), width, poolHeight, poolLength);
          this.objects.active.syncPreviousPosition();
        }
        if (this.controls.paused) this.draw();
      },
      onPoolHeightChange: (height) => {
        const poolWidth = this.controls.poolShape === 'Box' ? 1.0 : this.controls.poolWidth;
        const poolLength = this.controls.poolShape === 'Box' ? 1.0 : this.controls.poolLength;
        this.renderer.setPoolShape(
          this.controls.poolShape,
          this.controls.cornerRadius,
          poolWidth,
          height,
          poolLength
        );
        if (this.objects.active) {
          const floor = this.objects.active.floorY(height);
          if (this.objects.active.position.y < floor) {
            this.objects.active.position.y = floor;
            this.objects.active.velocity.y = 0;
          }
          this.objects.active.moveBy(new THREE.Vector3(0, 0, 0), poolWidth, height, poolLength);
          this.objects.active.syncPreviousPosition();
        }
        if (this.controls.paused) this.draw();
      },
      onPoolLengthChange: (length) => {
        const poolWidth = this.controls.poolShape === 'Box' ? 1.0 : this.controls.poolWidth;
        const poolHeight = this.controls.poolShape === 'Box' ? 1.0 : this.controls.poolHeight;
        this.renderer.setPoolShape(
          this.controls.poolShape,
          this.controls.cornerRadius,
          poolWidth,
          poolHeight,
          length
        );
        if (this.objects.active) {
          this.objects.active.moveBy(new THREE.Vector3(0, 0, 0), poolWidth, poolHeight, length);
          this.objects.active.syncPreviousPosition();
        }
        if (this.controls.paused) this.draw();
      },
    });

    if (this.host) {
      this.controls.hide();
      this.objects.select(NO_OBJECT, this.water, 1);
      this.renderer.setWaterOptics(this.objects.optics);
      this.renderer.getWaterMeshBack().visible = false;
      this.renderer.lightDir.set(...daylightOptics.sunDirection).normalize();
      Object.assign(this.controls, {
        poolShape: 'Rounded Box',
        cornerRadius: poolLayout.cornerRadius,
        poolWidth: poolLayout.halfWidth,
        poolHeight: poolLayout.depth,
        poolLength: poolLayout.halfLength,
      });
      this.renderer.setPoolShape('Rounded Box', poolLayout.cornerRadius, poolLayout.halfWidth, poolLayout.depth, poolLayout.halfLength);
      this.rim = createPoolRim();
      this.deck = createPoolDeck();
      this.scene.add(this.rim, this.deck);
      this.toys = new FloatingToys();
      this.scene.add(this.toys.root);
      this.cameraController.setStageyView(poolLayout.pitch, poolLayout.yaw);
    }

    // Connect user mouse/touch controllers for orbiting, zooming, and dragging objects
    this.interaction = new InteractionController({
      canvas: this.webglRenderer.domElement,
      scopedKeyboard: !!this.host,
      camera: this.camera,
      cameraController: this.cameraController,
      water: this.water,
      renderer: this.renderer,
      objects: this.objects,
      controls: this.controls,
      draw: this.draw,
    });
    this.interaction.connect();

    // Generate initial drops to create ambient starting waves
    if (!this.host) this.seedWater();
    if (loading && !this.host) loading.innerHTML = '';
    if (!this.host) {

    // Setup responsive help panel toggle
    const help = document.getElementById('help')!;
    const helpToggle = document.getElementById('help-toggle')!;
    helpToggle.addEventListener('click', () => {
      help.classList.toggle('collapsed');
      helpToggle.textContent = help.classList.contains('collapsed') ? 'menu' : 'chevron_right';
    }, { signal: this.events.signal });

    // Collapse help panel when clicking outside of it (mobile only)
    window.addEventListener('pointerdown', (e) => {
      const isMobile = window.matchMedia('(max-width: 600px)').matches;
      if (isMobile && !help.classList.contains('collapsed')) {
        const target = e.target as HTMLElement;
        if (!help.contains(target) && !helpToggle.contains(target)) {
          help.classList.add('collapsed');
          helpToggle.textContent = 'menu';
        }
      }
    }, { signal: this.events.signal });

    }
    window.addEventListener('resize', this.resize, { signal: this.events.signal });
    if (this.host) {
      document.addEventListener('visibilitychange', this.onVisibilityChange, { signal: this.events.signal });
      this.observer = new ResizeObserver(this.resize);
      this.observer.observe(this.host);
    }

    this.previousTime = performance.now();
    this.renderReady = true;
    this.resize();
  }

  /**
   * Spawns 20 random initial ripples in the pool to seed the simulation.
   */
  private seedWater() {
    const poolWidth = this.controls.poolShape === 'Box' ? 1.0 : this.controls.poolWidth;
    const poolLength = this.controls.poolShape === 'Box' ? 1.0 : this.controls.poolLength;
    for (let i = 0; i < (this.host ? 8 : 20); i++) {
      this.water.addDrop(
        Math.random() * 1.8 - 0.9,
        Math.random() * 1.8 - 0.9,
        0.03,
        (i % 2 === 0 ? -1 : 1) * (this.host ? 0.004 : 0.01),
        poolWidth,
        poolLength
      );
    }
  }

  /**
   * Main requestAnimationFrame animation loop.
   * Advances simulation time and draws the updated state on screen.
   */
  private animate = (time: number) => {
    this.frame = null;
    if (!this.canRender()) return;
    const measured = this.performanceDiagnostics?.beginFrame(time, true) ?? false;
    try {
      const themeChanged = this.advanceTheme(time);
      if (!this.controls.paused) {
        // Advance physics simulation
        this.update((time - this.previousTime) / 1000);
        // Execute WebGL rendering pipeline passes
        this.draw();
      } else if (themeChanged) {
        this.draw();
      }
      this.previousTime = time;
    } finally {
      this.performanceDiagnostics?.endFrame(measured);
    }
    if (this.canAnimate()) this.startAnimation();
    else this.performanceDiagnostics?.resetFrameBaseline();
  };

  /**
   * Updates physical coordinates, bounds, and executes wave heightmap update passes on the GPU.
   */
  private update(seconds: number) {
    if (seconds > 1) return; // Avoid physics explosion on long inactive tabs

    this.interaction.update(seconds);
    const poolWidth = this.controls.poolShape === 'Box' ? 1.0 : this.controls.poolWidth;
    const poolHeight = this.controls.poolShape === 'Box' ? 1.0 : this.controls.poolHeight;
    const poolLength = this.controls.poolShape === 'Box' ? 1.0 : this.controls.poolLength;

    // 1. Update obstacle physics (buoyancy, bounds-clamping) and write displacements
    this.objects.update(
      seconds,
      {
        dragging: this.interaction.draggingObject,
        physicsEnabled: this.controls.physicsEnabled,
        densityEnabled: this.controls.densityEnabled,
        density: this.controls.density,
        gravity: this.gravity,
        poolWidth,
        poolHeight,
        poolLength,
      },
      this.water
    );

    if (this.host) {
      const dt = Math.max(0, Math.min(seconds, 0.05));
      this.visualTime += dt;
      this.renderer.setVisualTime(this.visualTime);
      this.simulationDebt = Math.min(this.simulationDebt + dt, 0.05);
      while (this.simulationDebt >= 1 / 60) {
        this.water.stepSimulation(poolWidth, poolLength);
        this.water.stepSimulation(poolWidth, poolLength);
        this.simulationDebt -= 1 / 60;
      }
    } else {
      this.water.stepSimulation(poolWidth, poolLength);
      this.water.stepSimulation(poolWidth, poolLength);
    }

    // 3. Recompute wave normals from height derivatives
    this.water.updateNormals(poolWidth, poolLength);

    // 4. Update optics settings (refraction indices / positions)
    this.renderer.setWaterOptics(this.objects.optics);
  }

  /**
   * Renders the scene from the camera's current perspective.
   * Runs sequentially through all WebGL passes (Refraction maps, Caustics maps, Pool walls, Water boundaries).
   */
  private draw = () => {
    if (!this.canRender()) return;
    const measured = this.performanceDiagnostics?.beginFrame(performance.now(), false) ?? false;
    try {
      this.interaction.preparePausedDraw();
      this.cameraController.apply(this.camera);
      const poolWidth = this.controls.poolShape === 'Box' ? 1.0 : this.controls.poolWidth;
      const poolHeight = this.controls.poolShape === 'Box' ? 1.0 : this.controls.poolHeight;
      const poolLength = this.controls.poolShape === 'Box' ? 1.0 : this.controls.poolLength;

      // Bind object heightmap uniforms
      this.objects.prepareRender(this.water, poolWidth, poolHeight, poolLength);
      // 1. Render object shadow & reflection/refraction maps
      this.renderer.updateObjectTextures(this.scene, this.camera, this.objects.active?.mesh ?? null);
      // 2. Render dynamic caustics texture
      this.renderer.updateCaustics(this.water);
      // 3. Render pool walls and floor mesh
      this.renderer.renderPool(this.water);
      // 4. Render water surface meshes
      this.renderer.renderWater(this.water, this.camera);
      // 5. Draw final composited scene on screen
      // CausticsPass uses a black clear color for its offscreen target.
      // Restore the intended display clear color only before the final scene.
      if (this.host) this.webglRenderer.setClearColor(this.clearColor.copy(this.dayClear).lerp(this.nightClear, this.nightMix), 1);
      this.toys?.update(this.visualTime, this.nightMix);
      this.webglRenderer.render(this.scene, this.camera);
      if(this.onToyPosition) this.toys?.project(this.camera, this.onToyPosition);
    } finally {
      this.performanceDiagnostics?.endFrame(measured);
    }
  };

  /**
   * Window resize handler. Recomputes camera aspect ratio projection and resizes render targets.
   * Desktop: canvas and info panel side by side. Mobile: info panel floats on top.
   */
  private resize = () => {
    if (this.disposed || !this.renderReady || (this.host && (!this.active || document.hidden))) return;
    const help = document.getElementById('help')!;
    const isMobile = window.matchMedia('(max-width: 600px)').matches;

    // Mobile uses full width, desktop subtracts help panel width
    const bounds = this.host?.getBoundingClientRect();
    const width = this.host ? bounds!.width : Math.max(1, isMobile ? window.innerWidth : window.innerWidth - help.clientWidth - 20);
    const height = this.host ? bounds!.height : Math.max(1, window.innerHeight);

    if (this.host && (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0)) return;
    if (this.host && width === this.lastWidth && height === this.lastHeight) {
      if (this.controls.paused) this.draw();
      this.startAnimation();
      return;
    }
    this.lastWidth = width;
    this.lastHeight = height;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    if (this.host) {
      // Fit the complete rim in both landscape and narrow containers.
      const vertical = THREE.MathUtils.degToRad(this.camera.fov / 2);
      const horizontal = Math.atan(Math.tan(vertical) * this.camera.aspect);
      const distance = Math.max(
        (poolLayout.halfWidth + poolLayout.rimWidth) / Math.tan(horizontal),
        (poolLayout.halfLength + poolLayout.rimWidth) / Math.tan(vertical)
      ) * 1.09;
      this.cameraController.fitStageyView(distance);
    }
    this.webglRenderer.setSize(width, height);
    this.renderer.setSize(width, height);
    this.draw();
    this.startAnimation();
  };

  private canRender() {
    return !this.disposed && this.renderReady &&
      (!this.host || (this.active && !document.hidden && this.lastWidth > 0 && this.lastHeight > 0));
  }

  private startAnimation() {
    if (this.frame !== null || !this.canAnimate()) return;
    this.frame = requestAnimationFrame(this.animate);
  }

  private canAnimate() {
    return this.canRender() && (!this.controls?.paused || this.nightMix !== this.themeTarget);
  }

  private stopAnimation() {
    this.performanceDiagnostics?.resetFrameBaseline();
    if (this.frame === null) return;
    cancelAnimationFrame(this.frame);
    this.frame = null;
  }

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.stopAnimation();
      this.simulationDebt = 0;
      return;
    }
    if (this.active) {
      this.previousTime = performance.now();
      this.simulationDebt = 0;
      this.resize();
    }
  };

  /**
   * Switch the active simulation object.
   */
  private selectSimulationObject = (name: string) => {
    const poolWidth = this.controls.poolShape === 'Box' ? 1.0 : this.controls.poolWidth;
    const poolHeight = this.controls.poolShape === 'Box' ? 1.0 : this.controls.poolHeight;
    const poolLength = this.controls.poolShape === 'Box' ? 1.0 : this.controls.poolLength;

    // Switch object in registry and clamp its position
    this.objects.select(name, this.water, this.controls.instanceCount, poolWidth, poolHeight, poolLength);
    this.renderer.setWaterOptics(this.objects.optics);

    this.interaction.cancelDrag();
    this.controls.setPhysicsAvailable(name !== NO_OBJECT);
    this.water.updateNormals(poolWidth, poolLength);
    this.renderer.updateCaustics(this.water);
    this.draw();
  };
  private contextLost = (event: Event) => {
    event.preventDefault();
    this.dispose();
    this.onError?.(new Error('WebGL context lost'));
  };

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.stopAnimation();
    this.performanceDiagnostics?.disable();
    if (this.performanceConsoleApi && window.stageyPoolPerf === this.performanceConsoleApi) {
      delete window.stageyPoolPerf;
    }
    this.observer?.disconnect();
    this.events.abort();
    this.interaction?.disconnect();
    this.controls?.dispose();
    // Simulation object meshes own their materials and geometries.
    // Embedded mode deliberately excludes asynchronous duck loading until model integration.
    this.scene.traverse(object => {
      if (object instanceof THREE.InstancedMesh) {
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach(material => material.dispose());
        object.dispose();
      }
    });
    this.toys?.dispose();
    this.rim?.geometry.dispose();
    this.rim?.material.dispose();
    this.stageyTiles?.dispose();
    this.deck?.geometry.dispose();
    this.deck?.material.map?.dispose();
    this.deck?.material.dispose();
    this.renderer?.dispose();
    this.water?.dispose();
    this.assets?.tileTexture.dispose();
    this.assets?.cubemap.dispose();
    this.scene.clear();
    if (this.webglRenderer) {
      this.webglRenderer.dispose();
      this.webglRenderer.forceContextLoss();
      this.webglRenderer.domElement.remove();
    }
  }
}
