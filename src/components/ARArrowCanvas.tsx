import React, { useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { DirectionType } from '../types/navigationTypes';
import {
  ARTrackingMode,
  getArrowPoseForDirection,
  normalizeAngleDelta,
  XRNavigator,
} from '../services/webxrService';

export interface ARArrowHandle {
  startWebXR: (domOverlayRoot: HTMLElement | null) => Promise<boolean>;
  stopWebXR: () => Promise<void>;
  calibrateHeading: () => void;
}

interface ARArrowCanvasProps {
  direction: DirectionType;
  hasArrived: boolean;
  deviceAlphaDeg: number | null;
  deviceBetaDeg: number | null;
  onModeChange: (mode: ARTrackingMode, detail?: string) => void;
  onWebXRSurfaceHit?: (hasHit: boolean) => void;
}

const _hitPoseMatrix = new THREE.Matrix4();
const _hitPos = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createBeveledArrowGroup(): {
  group: THREE.Group;
  disposables: Array<{ dispose: () => void }>;
} {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Primary 3D extruded emerald-green arrow silhouette (pointing along -Z after X rotation)
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 0.56); // tip
  arrowShape.lineTo(0.36, 0.08);
  arrowShape.lineTo(0.15, 0.08);
  arrowShape.lineTo(0.15, -0.46);
  arrowShape.lineTo(-0.15, -0.46);
  arrowShape.lineTo(-0.15, 0.08);
  arrowShape.lineTo(-0.36, 0.08);
  arrowShape.closePath();

  const arrowGeo = new THREE.ExtrudeGeometry(arrowShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 3,
  });
  arrowGeo.center();
  // Lay flat in XZ plane pointing toward -Z
  arrowGeo.rotateX(-Math.PI / 2);

  const arrowMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.42,
    roughness: 0.25,
    metalness: 0.35,
  });
  const arrowMesh = new THREE.Mesh(arrowGeo, arrowMat);
  arrowMesh.position.y = 0.04;
  group.add(arrowMesh);
  disposables.push(arrowGeo, arrowMat);

  // 2. Secondary metallic inner chevron ridge on top surface
  const ridgeShape = new THREE.Shape();
  ridgeShape.moveTo(0, 0.42);
  ridgeShape.lineTo(0.2, 0.14);
  ridgeShape.lineTo(0.06, 0.14);
  ridgeShape.lineTo(0.06, -0.32);
  ridgeShape.lineTo(-0.06, -0.32);
  ridgeShape.lineTo(-0.06, 0.14);
  ridgeShape.lineTo(-0.2, 0.14);
  ridgeShape.closePath();

  const ridgeGeo = new THREE.ExtrudeGeometry(ridgeShape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  ridgeGeo.center();
  ridgeGeo.rotateX(-Math.PI / 2);

  const ridgeMat = new THREE.MeshStandardMaterial({
    color: 0xa7f3d0,
    emissive: 0x34d399,
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.78,
  });
  const ridgeMesh = new THREE.Mesh(ridgeGeo, ridgeMat);
  ridgeMesh.position.y = 0.115;
  group.add(ridgeMesh);
  disposables.push(ridgeGeo, ridgeMat);

  // 3. Base directional halo ring beneath the arrow
  const ringGeo = new THREE.TorusGeometry(0.54, 0.022, 12, 48);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.55,
    roughness: 0.3,
    metalness: 0.65,
    transparent: true,
    opacity: 0.85,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = -0.09;
  group.add(ringMesh);
  disposables.push(ringGeo, ringMat);

  // 4. Forward pointer tip beacon crystal
  const tipGeo = new THREE.ConeGeometry(0.055, 0.14, 16);
  tipGeo.rotateX(-Math.PI / 2);
  const tipMat = new THREE.MeshStandardMaterial({
    color: 0xecfdf5,
    emissive: 0x6ee7b7,
    emissiveIntensity: 0.65,
    roughness: 0.15,
    metalness: 0.85,
  });
  const tipMesh = new THREE.Mesh(tipGeo, tipMat);
  tipMesh.position.set(0, 0.05, -0.62);
  group.add(tipMesh);
  disposables.push(tipGeo, tipMat);

  return { group, disposables };
}

function createArrivalBeaconGroup(): {
  group: THREE.Group;
  disposables: Array<{ dispose: () => void }>;
} {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Floating faceted emerald diamond
  const gemGeo = new THREE.OctahedronGeometry(0.28, 0);
  gemGeo.scale(1, 1.35, 1);
  const gemMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.55,
    roughness: 0.18,
    metalness: 0.5,
  });
  const gemMesh = new THREE.Mesh(gemGeo, gemMat);
  gemMesh.position.y = 0.18;
  group.add(gemMesh);
  disposables.push(gemGeo, gemMat);

  // 2. Inner brushed-metal orbit ring
  const orbitGeo = new THREE.TorusGeometry(0.42, 0.025, 12, 48);
  orbitGeo.rotateX(Math.PI / 2);
  const orbitMat = new THREE.MeshStandardMaterial({
    color: 0xa7f3d0,
    emissive: 0x34d399,
    emissiveIntensity: 0.45,
    roughness: 0.2,
    metalness: 0.8,
  });
  const orbitMesh = new THREE.Mesh(orbitGeo, orbitMat);
  orbitMesh.position.y = -0.14;
  group.add(orbitMesh);
  disposables.push(orbitGeo, orbitMat);

  // 3. Outer grounding ring
  const outerGeo = new THREE.RingGeometry(0.48, 0.55, 48);
  outerGeo.rotateX(-Math.PI / 2);
  const outerMat = new THREE.MeshBasicMaterial({
    color: 0x6ee7b7,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
  });
  const outerMesh = new THREE.Mesh(outerGeo, outerMat);
  outerMesh.position.y = -0.18;
  group.add(outerMesh);
  disposables.push(outerGeo, outerMat);

  return { group, disposables };
}

export const ARArrowCanvas = React.forwardRef<ARArrowHandle, ARArrowCanvasProps>(
  (
    {
      direction,
      hasArrived,
      deviceAlphaDeg,
      deviceBetaDeg,
      onModeChange,
      onWebXRSurfaceHit,
    },
    ref
  ) => {
    const mountRef = useRef<HTMLDivElement | null>(null);

    // Mutable refs read inside render loop so React prop updates never tear down WebGL
    const directionRef = useRef<DirectionType>(direction);
    const arrivedRef = useRef<boolean>(hasArrived);
    const alphaRef = useRef<number | null>(deviceAlphaDeg);
    const betaRef = useRef<number | null>(deviceBetaDeg);
    const calibratedAlphaRef = useRef<number | null>(null);
    const modeCallbackRef = useRef(onModeChange);
    const hitCallbackRef = useRef(onWebXRSurfaceHit);

    directionRef.current = direction;
    arrivedRef.current = hasArrived;
    alphaRef.current = deviceAlphaDeg;
    betaRef.current = deviceBetaDeg;
    modeCallbackRef.current = onModeChange;
    hitCallbackRef.current = onWebXRSurfaceHit;

    // WebXR runtime refs
    const xrSessionRef = useRef<XRSession | null>(null);
    const xrHitTestSourceRef = useRef<XRHitTestSource | null>(null);
    const xrAnchorRef = useRef<XRAnchor | null>(null);
    const xrRefSpaceRef = useRef<XRReferenceSpace | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const rootAnchorGroupRef = useRef<THREE.Group | null>(null);

    const resumeStandardLoopRef = useRef<(() => void) | null>(null);
    const stopStandardLoopRef = useRef<(() => void) | null>(null);
    const xrLoopCallbackRef = useRef<((time: number, frame?: XRFrame) => void) | null>(null);

    const stopWebXRSesion = async () => {
      if (xrHitTestSourceRef.current) {
        try {
          xrHitTestSourceRef.current.cancel();
        } catch {
          // ignore
        }
        xrHitTestSourceRef.current = null;
      }
      if (xrAnchorRef.current) {
        try {
          xrAnchorRef.current.delete();
        } catch {
          // ignore
        }
        xrAnchorRef.current = null;
      }
      xrRefSpaceRef.current = null;
      const session = xrSessionRef.current;
      xrSessionRef.current = null;
      if (session) {
        try {
          await session.end();
        } catch {
          // ignore already ended
        }
      }
      if (rendererRef.current) {
        rendererRef.current.setAnimationLoop(null);
        rendererRef.current.xr.enabled = false;
      }
      if (rootAnchorGroupRef.current) {
        rootAnchorGroupRef.current.position.set(0, -0.34, -1.65);
      }
      resumeStandardLoopRef.current?.();
      modeCallbackRef.current('camera-simulation');
    };

    useImperativeHandle(ref, () => ({
      calibrateHeading: () => {
        if (alphaRef.current !== null) {
          calibratedAlphaRef.current = alphaRef.current;
        }
      },
      stopWebXR: stopWebXRSesion,
      startWebXR: async (domOverlayRoot: HTMLElement | null) => {
        const nav = navigator as unknown as XRNavigator;
        const renderer = rendererRef.current;
        if (!nav.xr || !renderer) return false;
        if (xrSessionRef.current) return true;

        try {
          const optionalFeatures: string[] = ['hit-test', 'anchors', 'local-floor'];
          const sessionInit: Record<string, unknown> = {
            requiredFeatures: ['local'],
            optionalFeatures,
          };
          if (domOverlayRoot) {
            optionalFeatures.push('dom-overlay');
            sessionInit.domOverlay = { root: domOverlayRoot };
          }

          const session = await nav.xr.requestSession('immersive-ar', sessionInit);
          xrSessionRef.current = session;
          stopStandardLoopRef.current?.();
          renderer.xr.enabled = true;
          renderer.xr.setReferenceSpaceType('local');
          await renderer.xr.setSession(session);

          if (xrLoopCallbackRef.current) {
            renderer.setAnimationLoop(xrLoopCallbackRef.current);
          }

          const refSpace = await session.requestReferenceSpace('local');
          xrRefSpaceRef.current = refSpace;

          // Optional Hit Test setup for real-world floor placement
          try {
            const viewerSpace = await session.requestReferenceSpace('viewer');
            if (typeof session.requestHitTestSource === 'function') {
              const hitSource = await session.requestHitTestSource({
                space: viewerSpace,
              });
              xrHitTestSourceRef.current = hitSource ?? null;
            }
          } catch {
            xrHitTestSourceRef.current = null;
          }

          session.addEventListener('end', () => {
            xrSessionRef.current = null;
            xrHitTestSourceRef.current = null;
            xrRefSpaceRef.current = null;
            if (rendererRef.current) {
              rendererRef.current.setAnimationLoop(null);
              rendererRef.current.xr.enabled = false;
            }
            if (rootAnchorGroupRef.current) {
              rootAnchorGroupRef.current.position.set(0, -0.34, -1.65);
            }
            resumeStandardLoopRef.current?.();
            modeCallbackRef.current('camera-simulation');
          });

          modeCallbackRef.current('webxr-ar');
          return true;
        } catch (err) {
          const message =
            err instanceof Error ? err.message : 'WebXR session failed';
          modeCallbackRef.current('camera-simulation', message);
          return false;
        }
      },
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareWebGL();
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(58, width / height, 0.05, 50);
      camera.position.set(0, 0.15, 0);

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
      );
      renderer.setSize(width, height);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      rendererRef.current = renderer;

      container.appendChild(renderer.domElement);

      // Studio environment reflections for crisp metallic bevels
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      pmremGenerator.dispose();
      roomEnv.dispose();

      // Warm key + cool hemisphere fill lighting rig
      const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x064e3b, 0.85);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.55);
      keyLight.position.set(2.2, 4.0, 2.5);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x6ee7b7, 0.75);
      rimLight.position.set(-2.5, 1.5, -2.5);
      scene.add(rimLight);

      // Root spatial anchor group (placed ahead of viewer in Camera Simulation, or anchored via WebXR hit-test)
      const rootAnchorGroup = new THREE.Group();
      rootAnchorGroup.position.set(0, -0.34, -1.65);
      scene.add(rootAnchorGroup);
      rootAnchorGroupRef.current = rootAnchorGroup;

      const { group: arrowGroup, disposables: arrowDisposables } =
        createBeveledArrowGroup();
      const { group: arrivalGroup, disposables: arrivalDisposables } =
        createArrivalBeaconGroup();
      arrivalGroup.visible = false;

      rootAnchorGroup.add(arrowGroup);
      rootAnchorGroup.add(arrivalGroup);

      // Smooth animation state
      const clock = new THREE.Clock();
      let currentYaw = 0;
      let currentPitch = 0;
      let frameId = 0;
      let standardLoopActive = true;
      let disposed = false;

      const handleResize = () => {
        if (!container || disposed) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        if (w <= 0 || h <= 0) return;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        if (!renderer.xr.isPresenting) {
          renderer.setSize(w, h);
        }
      };

      const resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(container);
      window.addEventListener('resize', handleResize);

      function updateScene(delta: number, elapsed: number, xrFrame?: XRFrame) {
        const pose = getArrowPoseForDirection(directionRef.current);
        const showArrival = arrivedRef.current || pose.isArrival;

        arrowGroup.visible = !showArrival;
        arrivalGroup.visible = showArrival;

        // If WebXR session is active, update hit-test / anchor pose
        if (xrFrame && xrRefSpaceRef.current) {
          const viewerPose = xrFrame.getViewerPose(xrRefSpaceRef.current);
          if (xrAnchorRef.current) {
            const anchorPose = xrFrame.getPose(
              xrAnchorRef.current.anchorSpace,
              xrRefSpaceRef.current
            );
            if (anchorPose) {
              _hitPoseMatrix.fromArray(anchorPose.transform.matrix);
              _hitPos.setFromMatrixPosition(_hitPoseMatrix);
              rootAnchorGroup.position.lerp(_hitPos, 0.25);
            }
          } else if (xrHitTestSourceRef.current) {
            const hitResults = xrFrame.getHitTestResults(
              xrHitTestSourceRef.current
            );
            if (hitResults.length > 0) {
              const hit = hitResults[0];
              const hitPose = hit.getPose(xrRefSpaceRef.current);
              if (hitPose) {
                _hitPoseMatrix.fromArray(hitPose.transform.matrix);
                _hitPos.setFromMatrixPosition(_hitPoseMatrix);
                rootAnchorGroup.position.lerp(_hitPos, 0.2);
                hitCallbackRef.current?.(true);

                // Create persistent spatial anchor once if supported
                if (typeof hit.createAnchor === 'function' && !xrAnchorRef.current) {
                  void hit
                    .createAnchor()
                    .then((anchor) => {
                      if (!disposed) {
                        xrAnchorRef.current = anchor;
                      }
                    })
                    .catch(() => {
                      // Anchor creation optional
                    });
                }
              }
            } else if (viewerPose) {
              hitCallbackRef.current?.(false);
            }
          } else if (viewerPose) {
            // Keep floating 1.6m ahead of viewer if no hit-test
            const pos = viewerPose.transform.position;
            const ori = viewerPose.transform.orientation;
            const forward = new THREE.Vector3(0, -0.35, -1.65).applyQuaternion(
              new THREE.Quaternion(ori.x, ori.y, ori.z, ori.w)
            );
            rootAnchorGroup.position.set(
              pos.x + forward.x,
              pos.y + forward.y,
              pos.z + forward.z
            );
          }
        }

        // Compute relative device orientation heading offset when calibrated/available
        let headingOffsetRad = 0;
        if (alphaRef.current !== null) {
          if (calibratedAlphaRef.current === null) {
            calibratedAlphaRef.current = alphaRef.current;
          }
          const deltaDeg = alphaRef.current - calibratedAlphaRef.current;
          headingOffsetRad = THREE.MathUtils.degToRad(deltaDeg);
        }

        const targetYaw = pose.yawRad - (renderer.xr.isPresenting ? 0 : headingOffsetRad);
        const yawDelta = normalizeAngleDelta(currentYaw, targetYaw);
        currentYaw += yawDelta * (1 - Math.exp(-8 * delta));
        currentPitch = THREE.MathUtils.damp(currentPitch, pose.pitchRad, 8, delta);

        // Gentle floating bob on Y
        const bobY = Math.sin(elapsed * 2.4) * 0.035;

        // Slight pitch tilt so user sees 3D arrow thickness clearly in perspective camera
        const tiltFromPhone =
          betaRef.current !== null && !renderer.xr.isPresenting
            ? THREE.MathUtils.clamp(
                THREE.MathUtils.degToRad((betaRef.current - 60) * 0.18),
                -0.25,
                0.25
              )
            : 0;

        arrowGroup.rotation.set(currentPitch + tiltFromPhone, currentYaw, 0);
        arrowGroup.position.y = bobY;

        arrivalGroup.rotation.y = elapsed * 1.1;
        arrivalGroup.position.y = bobY;
      }

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed || !standardLoopActive) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      const renderXRFrame = (_time: number, frame?: XRFrame) => {
        if (disposed) return;
        const delta = Math.min(clock.getDelta(), 0.1);
        const elapsed = clock.elapsedTime;
        updateScene(delta, elapsed, frame);
        renderer.render(scene, camera);
      };

      const tickStandard = () => {
        if (disposed || !standardLoopActive || renderer.xr.isPresenting) return;
        const delta = Math.min(clock.getDelta(), 0.1);
        const elapsed = clock.elapsedTime;
        updateScene(delta, elapsed);
        renderer.render(scene, camera);
        if (isSoftwareGl) {
          afterDraw(tickStandard);
        } else {
          frameId = requestAnimationFrame(tickStandard);
        }
      };

      xrLoopCallbackRef.current = renderXRFrame;
      stopStandardLoopRef.current = () => {
        standardLoopActive = false;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
      };
      resumeStandardLoopRef.current = () => {
        if (disposed || standardLoopActive) return;
        standardLoopActive = true;
        tickStandard();
      };

      tickStandard();

      return () => {
        disposed = true;
        standardLoopActive = false;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        resizeObserver.disconnect();
        window.removeEventListener('resize', handleResize);
        renderer.setAnimationLoop(null);

        void stopWebXRSesion();

        [...arrowDisposables, ...arrivalDisposables].forEach((d) => d.dispose());
        envTarget.dispose();
        renderer.dispose();
        rendererRef.current = null;
        if (renderer.domElement.parentElement === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, []);

    return (
      <div
        ref={mountRef}
        className="absolute inset-0 z-10 pointer-events-none"
        aria-hidden="true"
      />
    );
  }
);

ARArrowCanvas.displayName = 'ARArrowCanvas';
