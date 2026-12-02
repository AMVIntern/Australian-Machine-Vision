"use client";

import * as React from "react";
import { getCameraStationPosition } from "@/components/home/inspection-line";
import { buildCameraRig, createCameraScene, LED_RING_Z } from "@/components/home/camera-rig";

const FOV_DEG = 34;
const CAMERA_Z = 10;
const RIG_SCALE_PX = 34;
const MAX_MOUSE_TILT = (6 * Math.PI) / 180;
const SETTLE_EPS = 0.0006;

// Fixed gantry-mounted pose: angled down onto the conveyor belt so the lens
// barrel, glowing LED ring, and machined cooling fins remain visible.
const BASE_RX = 1.28;
const BASE_RY = 0.06;
const BASE_RZ = 0;
const LENS_Y_OFFSET_PX = LED_RING_Z * Math.sin(BASE_RX) * RIG_SCALE_PX;

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

interface InspectionCamera3DProps {
  enabled: boolean;
  onReadyChange?: (ready: boolean) => void;
  onWebglFail?: () => void;
}

export function InspectionCamera3D({
  enabled,
  onReadyChange,
  onWebglFail,
}: InspectionCamera3DProps) {
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const onReadyChangeRef = React.useRef(onReadyChange);
  const onWebglFailRef = React.useRef(onWebglFail);

  React.useEffect(() => {
    onReadyChangeRef.current = onReadyChange;
    onWebglFailRef.current = onWebglFail;
  }, [onReadyChange, onWebglFail]);

  React.useEffect(() => {
    if (!enabled) return;
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      // Wait for an idle moment so the ~700 KB three.js chunk doesn't compete with first paint and hydration.
      await new Promise<void>((resolve) =>
        "requestIdleCallback" in window
          ? requestIdleCallback(() => resolve(), { timeout: 2000 })
          : setTimeout(resolve, 300)
      );
      if (cancelled) return;
      const THREE = await import("three");
      if (cancelled || !canvasRef.current || !wrapperRef.current) return;

      const view = createCameraScene(THREE, canvas, FOV_DEG, CAMERA_Z);
      if (!view) {
        if (!cancelled) onWebglFailRef.current?.();
        return;
      }
      const { renderer, scene, camera, tealRim } = view;

      const { root, ledRingMat } = buildCameraRig(THREE);
      scene.add(root);

      const baseEmissive = new THREE.Color(0x14a49c);
      const hoverEmissive = new THREE.Color(0x22d3ee);
      const heroSection = wrapper.closest("section");

      let vw = wrapper.clientWidth;
      let vh = wrapper.clientHeight;
      const halfVisH = Math.tan(((FOV_DEG * Math.PI) / 180) * 0.5) * CAMERA_Z;
      let halfVisW = halfVisH * (vw / Math.max(1, vh));
      let station = getCameraStationPosition(vw, vh);
      let rigCenterY = station.apexY - LENS_Y_OFFSET_PX * station.s;

      const placeRig = () => {
        const unitsPerPx = (2 * halfVisH) / Math.max(1, vh);
        const rigScale = RIG_SCALE_PX * station.s * unitsPerPx;
        rigCenterY = station.apexY - LENS_Y_OFFSET_PX * station.s;
        const rootWorldX = ((station.captureX / Math.max(1, vw)) * 2 - 1) * halfVisW;
        const rootWorldY = (1 - (rigCenterY / Math.max(1, vh)) * 2) * halfVisH;

        root.position.set(rootWorldX, rootWorldY, 0);
        root.scale.setScalar(rigScale);
      };

      const updateViewport = () => {
        vw = wrapper.clientWidth;
        vh = wrapper.clientHeight;
        if (vw <= 0 || vh <= 0) return;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(vw, vh, false);
        camera.aspect = vw / vh;
        camera.updateProjectionMatrix();
        halfVisW = halfVisH * camera.aspect;
        station = getCameraStationPosition(vw, vh);
        placeRig();
      };

      updateViewport();

      const cur = {
        mouseX: 0,
        mouseY: 0,
        hover: 0,
      };

      let targetMouseX = 0;
      let targetMouseY = 0;
      let targetHover = 0;
      let onScreen = true;
      let notifiedReady = false;
      let rafId: number | null = null;
      let lastFrameTime = performance.now();

      const canRender = () => !cancelled && !document.hidden && onScreen && vw > 0 && vh > 0;

      const requestFrame = () => {
        if (!canRender() || rafId !== null) return;
        lastFrameTime = performance.now();
        rafId = requestAnimationFrame(renderTick);
      };

      const renderTick = (now: number) => {
        rafId = null;
        if (!canRender()) return;

        const dt = clamp((now - lastFrameTime) / 1000, 0.001, 0.05);
        lastFrameTime = now;

        const fastK = 1 - Math.exp(-10 * dt);
        cur.mouseX = lerp(cur.mouseX, targetMouseX, fastK);
        cur.mouseY = lerp(cur.mouseY, targetMouseY, fastK);
        cur.hover = lerp(cur.hover, targetHover, fastK);

        const mouseYaw = cur.mouseX * MAX_MOUSE_TILT;
        const mousePitch = -cur.mouseY * MAX_MOUSE_TILT;
        root.rotation.set(BASE_RX + mousePitch, BASE_RY + mouseYaw, BASE_RZ);

        ledRingMat.emissive.copy(baseEmissive).lerp(hoverEmissive, cur.hover);
        ledRingMat.emissiveIntensity = 1.35 + cur.hover * 1.25;
        tealRim.intensity = 2.4 + cur.hover * 0.9;

        renderer.render(scene, camera);
        if (!notifiedReady) {
          notifiedReady = true;
          onReadyChangeRef.current?.(true);
        }

        const moving =
          Math.abs(cur.mouseX - targetMouseX) > SETTLE_EPS ||
          Math.abs(cur.mouseY - targetMouseY) > SETTLE_EPS ||
          Math.abs(cur.hover - targetHover) > SETTLE_EPS;

        if (moving) {
          rafId = requestAnimationFrame(renderTick);
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        if (!onScreen || vw <= 0 || vh <= 0) return;
        const rect = wrapper.getBoundingClientRect();
        const camScreenX = rect.left + station.captureX;
        const camScreenY = rect.top + rigCenterY;
        targetMouseX = clamp((e.clientX - camScreenX) / Math.max(1, rect.width * 0.5), -1, 1);
        targetMouseY = clamp(
          -(e.clientY - camScreenY) / Math.max(1, window.innerHeight * 0.5),
          -1,
          1
        );
        const target = e.target as Element | null;
        const interactive = target?.closest?.("a, button");
        targetHover = interactive && (!heroSection || heroSection.contains(interactive)) ? 1 : 0;
        requestFrame();
      };

      const onPointerLeave = () => {
        targetMouseX = 0;
        targetMouseY = 0;
        targetHover = 0;
        requestFrame();
      };

      const onVisibilityChange = () => {
        if (document.hidden) {
          if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
        } else {
          requestFrame();
        }
      };

      const onContextLost = (e: Event) => {
        e.preventDefault();
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        if (!cancelled) onWebglFailRef.current?.();
      };

      const docEl = document.documentElement;
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      docEl.addEventListener("pointerleave", onPointerLeave);
      window.addEventListener("blur", onPointerLeave);
      document.addEventListener("visibilitychange", onVisibilityChange);
      canvas.addEventListener("webglcontextlost", onContextLost);

      const ro = new ResizeObserver(() => {
        updateViewport();
        requestFrame();
      });
      ro.observe(wrapper);

      const io = new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        if (!onScreen) {
          if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
        } else {
          requestFrame();
        }
      });
      io.observe(wrapper);

      // Paint initial frame
      requestFrame();

      cleanup = () => {
        if (rafId !== null) cancelAnimationFrame(rafId);
        window.removeEventListener("pointermove", onPointerMove);
        docEl.removeEventListener("pointerleave", onPointerLeave);
        window.removeEventListener("blur", onPointerLeave);
        document.removeEventListener("visibilitychange", onVisibilityChange);
        canvas.removeEventListener("webglcontextlost", onContextLost);
        ro.disconnect();
        io.disconnect();

        view.dispose();
      };
    })();

    return () => {
      cancelled = true;
      cleanup?.();
      onReadyChangeRef.current?.(false);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={wrapperRef}
      className="pointer-events-none absolute inset-0"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
