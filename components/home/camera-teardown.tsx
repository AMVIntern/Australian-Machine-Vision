"use client";

import * as React from "react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { buildCameraRig, createCameraScene, LED_RING_Z } from "@/components/home/camera-rig";

const steps = [
  {
    label: "Optics and imaging",
    title: "The right camera for the job",
    body: "2D area-scan, line-scan and 3D laser profiling, chosen and engineered for the application.",
  },
  {
    label: "Lighting",
    title: "Consistent light, consistent results",
    body: "Lighting, triggering and calibration designed so every frame can be trusted.",
  },
  {
    label: "Vision software",
    title: "Classical vision and AI",
    body: "Rule-based measurement where geometry fits, and custom AI models trained on your product for the defects rules miss.",
  },
  {
    label: "One system",
    title: "Back together, on your line",
    body: "Integrated with your line controls and running 24/7, at line speeds up to 10 m/s.",
  },
];

const FOV_DEG = 30;
const CAMERA_Z = 9;
// How far each part travels along the lens axis when the camera is fully apart (rig units).
// The sensor leaves through the front, between body and lens, so it stays in view.
const EXPLODE = { lens: 1.0, light: 1.75, sensor: 0.5, board: -1.4 };
// Shift everything back while apart so the spread stays centred on the stage.
const APART_CENTER = -0.4;
// Inspection station layout (rig units): camera above, lens down, jars on a belt below.
const RIG_Y = 1.3;
const BELT_TOP = -1.5;
const JAR_SPACING = 1.7;
// Pose shown without scroll animation (reduced motion): the finished inspection.
const STATIC_PROGRESS = 0.75;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Scroll progress (0 to 1) to what the scene shows. One quarter per step. */
function poseAt(p: number) {
  return {
    // 1. Optics: the camera comes apart while it swings round, then goes back together.
    apart: smoothstep(0.04, 0.12, p) * (1 - smoothstep(0.2, 0.28, p)),
    spinY: p < 0.12 ? lerp(-2.6, -1.1, smoothstep(0, 0.12, p)) : lerp(-1.1, -0.8, clamp01((p - 0.12) / 0.13)),
    // 2. Lighting: it turns lens-down over a jar on the line, and the ring light comes on.
    toLine: smoothstep(0.2, 0.34, p),
    light: smoothstep(0.3, 0.4, p),
    // 3. Vision software: the camera view measures the jar, then the AI flags the defect.
    panel: smoothstep(0.5, 0.55, p) * (1 - smoothstep(0.84, 0.9, p)),
    classical: smoothstep(0.53, 0.6, p),
    ai: smoothstep(0.62, 0.68, p),
    verdict: smoothstep(0.7, 0.75, p),
    // 4. One system: the line runs, the rejected jar is pushed off, the next ones pass.
    run: smoothstep(0.76, 1, p),
    step: Math.min(steps.length - 1, Math.floor(p * steps.length)),
  };
}

function buildLine(THREE: typeof import("three")) {
  const line = new THREE.Group();
  const products = new THREE.Group();
  line.add(products);

  const beltMat = new THREE.MeshStandardMaterial({ color: 0x292524, metalness: 0.3, roughness: 0.7 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x78716c, metalness: 0.85, roughness: 0.3 });
  const cleatMat = new THREE.MeshStandardMaterial({ color: 0x3a3634, roughness: 0.8 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xa8a29e, metalness: 0.1, roughness: 0.2 });
  const labelMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.6 });
  const lidMat = new THREE.MeshStandardMaterial({ color: 0x78716c, metalness: 0.8, roughness: 0.3 });
  const defectMat = new THREE.MeshStandardMaterial({ color: 0xea580c, emissive: 0x9a3412, emissiveIntensity: 0.4 });

  const belt = new THREE.Mesh(new THREE.BoxGeometry(9, 0.1, 1.1), beltMat);
  belt.position.y = BELT_TOP - 0.05;
  line.add(belt);
  for (const z of [-0.58, 0.58]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(9, 0.08, 0.06), railMat);
    rail.position.set(0, BELT_TOP + 0.02, z);
    line.add(rail);
  }

  // Cleats ride with the products, so the belt reads as moving.
  const cleatGeo = new THREE.BoxGeometry(0.04, 0.012, 1.0);
  for (let x = -5; x <= 9; x += 0.45) {
    const cleat = new THREE.Mesh(cleatGeo, cleatMat);
    cleat.position.set(x, BELT_TOP + 0.006, 0);
    products.add(cleat);
  }

  const bodyGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.62, 32);
  const labelGeo = new THREE.CylinderGeometry(0.305, 0.305, 0.3, 32);
  const lidGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.12, 32);
  const makeJar = (x: number) => {
    const jar = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, glassMat);
    body.position.y = BELT_TOP + 0.31;
    const label = new THREE.Mesh(labelGeo, labelMat);
    label.position.y = BELT_TOP + 0.3;
    const lid = new THREE.Mesh(lidGeo, lidMat);
    lid.position.y = BELT_TOP + 0.68;
    jar.add(body, label, lid);
    jar.position.x = x;
    products.add(jar);
    return jar;
  };

  makeJar(-JAR_SPACING);
  const badJar = makeJar(0);
  makeJar(JAR_SPACING);
  makeJar(JAR_SPACING * 2);

  // A torn label, turned towards the viewer.
  const tear = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.012), defectMat);
  tear.position.set(0.31 * Math.sin(0.5), BELT_TOP + 0.33, 0.31 * Math.cos(0.5));
  tear.rotation.y = 0.5;
  badJar.add(tear);

  return { line, products, badJar };
}

export function CameraTeardown() {
  const reduceMotion = useReducedMotion();
  const trackRef = React.useRef<HTMLDivElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const listRef = React.useRef<HTMLOListElement>(null);
  const sectionRef = React.useRef<HTMLElement>(null);
  const barRef = React.useRef<HTMLDivElement>(null);
  const [active, setActive] = React.useState(0);
  const [ready, setReady] = React.useState(false);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const list = listRef.current;
    if (!track || !stage || !canvas || !list) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    const start = async () => {
      // Loaded only when the section approaches, so three.js never weighs on the first paint.
      const THREE = await import("three");
      if (cancelled) return;

      const view = createCameraScene(THREE, canvas, FOV_DEG, CAMERA_Z);
      if (!view) {
        setFailed(true);
        return;
      }
      const { renderer, scene, camera, ambient } = view;

      const world = new THREE.Group();
      scene.add(world);
      const { root: rig, ledRingMat, parts } = buildCameraRig(THREE);
      world.add(rig);
      const { line, products, badJar } = buildLine(THREE);
      world.add(line);

      // The ring light's beam, from the LED ring down to the belt.
      const beamLength = RIG_Y - LED_RING_Z - BELT_TOP;
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.85, beamLength, 40, 1, true), beamMat);
      beam.rotation.x = -Math.PI / 2; // narrow end at the ring, wide end on the belt
      beam.position.z = LED_RING_Z + beamLength / 2;
      parts.light.add(beam);

      const spot = new THREE.SpotLight(0xe0fbff, 0, 0, 0.42, 0.5, 0);
      spot.position.set(0, RIG_Y - LED_RING_Z, 0);
      spot.target.position.set(0, BELT_TOP, 0);
      world.add(spot, spot.target);

      const qSpin = new THREE.Quaternion();
      const qDown = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
      const spinEuler = new THREE.Euler();

      // Progress runs while the step list scrolls past the pinned stage. Side by side (lg),
      // that starts when the list reaches the stage's sticky top; stacked (phones), when it
      // reaches the stage's bottom edge, and ends when its last step is fully on screen.
      let startLine = 0;
      let travel = 1;
      let fitApart = 1;
      let fitLine = 1;
      let lineShiftX = 0;
      const resize = () => {
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        if (w <= 0 || h <= 0) return;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        const visH = 2 * Math.tan((FOV_DEG * Math.PI) / 360) * CAMERA_Z;
        const visW = visH * camera.aspect;
        fitApart = Math.min(visW / 5.8, visH / 3.2, 1.25); // camera fully apart: ~5 long, 3 tall, plus margin
        fitLine = Math.min(visW / 4.8, visH / 5.2, 1.05); // station: ~4 tall from rig to belt, plus margin
        lineShiftX = 0.17 * visW; // keeps the camera clear of the camera-view panel (top right)
        const stickyTop = parseFloat(getComputedStyle(stage).top) || 0;
        // Compare left edges: a pinned stage reports a shifted offsetTop, but never a shifted offsetLeft.
        const sideBySide = list.offsetLeft > stage.offsetLeft;
        startLine = sideBySide ? stickyTop : stickyTop + h;
        travel = sideBySide ? list.offsetHeight - h : list.offsetHeight - (window.innerHeight - startLine);
      };

      const progress = () => {
        if (reduceMotion) return STATIC_PROGRESS;
        return travel > 0 ? clamp01((startLine - list.getBoundingClientRect().top) / travel) : 0;
      };

      let shownStep = -1;
      let onScreen = false;
      let rafId: number | null = null;

      const render = () => {
        rafId = null;
        const pose = poseAt(progress());
        const scale = lerp(fitApart * lerp(1.45, 1, pose.apart), fitLine, pose.toLine);
        world.scale.setScalar(scale);
        world.position.set(-lineShiftX * pose.toLine, -0.45 * pose.toLine * scale, 0);
        world.rotation.set(0.28 * pose.toLine, -0.5 * pose.toLine, 0);

        rig.position.y = RIG_Y * pose.toLine;
        qSpin.setFromEuler(spinEuler.set(0.35, pose.spinY, 0));
        rig.quaternion.slerpQuaternions(qSpin, qDown, pose.toLine);
        const shift = APART_CENTER * pose.apart;
        parts.housing.position.z = shift;
        parts.lens.position.z = shift + EXPLODE.lens * pose.apart;
        parts.light.position.z = shift + EXPLODE.light * pose.apart;
        parts.sensor.position.z = shift + EXPLODE.sensor * pose.apart;
        parts.board.position.z = shift + EXPLODE.board * pose.apart;

        line.position.y = lerp(-6, 0, pose.toLine); // the line rises in from below
        products.position.x = -2 * JAR_SPACING * pose.run;
        // The rejected jar is pushed off the belt towards the viewer once it leaves the camera.
        const push = smoothstep(-0.9, -1.7, products.position.x);
        badJar.position.z = 1.4 * push;
        badJar.position.y = -0.9 * smoothstep(0.55, 1, push);
        badJar.rotation.x = 0.9 * smoothstep(0.4, 1, push);

        // Lighting: room light dims, ring light and beam come up, and pulse as each jar passes.
        let underCamera = 0;
        for (let i = -1; i <= 2; i++) {
          underCamera = Math.max(underCamera, 1 - Math.abs(i * JAR_SPACING + products.position.x) / 0.35);
        }
        const pulse = clamp01(underCamera) * smoothstep(0.76, 0.8, progress());
        ambient.intensity = lerp(1.35, 0.55, pose.light);
        spot.intensity = 3.5 * pose.light * (1 + 0.4 * pulse);
        beamMat.opacity = 0.14 * pose.light * (1 + 0.6 * pulse);
        beam.visible = pose.light > 0.01;
        ledRingMat.emissiveIntensity = 1.35 + 1.4 * pose.light + pulse;

        stage.style.setProperty("--panel", pose.panel.toFixed(3));
        stage.style.setProperty("--classical", pose.classical.toFixed(3));
        stage.style.setProperty("--ai", pose.ai.toFixed(3));
        stage.style.setProperty("--verdict", pose.verdict.toFixed(3));

        renderer.render(scene, camera);
        if (pose.step !== shownStep) {
          shownStep = pose.step;
          setActive(pose.step);
        }
      };

      const requestFrame = () => {
        if (cancelled || !onScreen || document.hidden || rafId !== null) return;
        rafId = requestAnimationFrame(render);
      };

      const stop = () => {
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = null;
        window.removeEventListener("scroll", requestFrame);
        document.removeEventListener("visibilitychange", requestFrame);
        canvas.removeEventListener("webglcontextlost", onContextLost);
        ro.disconnect();
        io.disconnect();
        view.dispose();
        cleanup = undefined;
      };

      function onContextLost(e: Event) {
        e.preventDefault();
        stop();
        setFailed(true);
      }

      resize();
      window.addEventListener("scroll", requestFrame, { passive: true });
      document.addEventListener("visibilitychange", requestFrame);
      canvas.addEventListener("webglcontextlost", onContextLost);
      const ro = new ResizeObserver(() => {
        resize();
        requestFrame();
      });
      ro.observe(stage);
      ro.observe(list);
      const io = new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        requestFrame();
      });
      io.observe(stage);

      // First frame now, so the model is in place before it scrolls into view.
      render();
      setReady(true);
      cleanup = stop;
    };

    const nearby = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        nearby.disconnect();
        start().catch(() => !cancelled && setFailed(true));
      },
      { rootMargin: "800px 0px" }
    );
    nearby.observe(track);

    return () => {
      cancelled = true;
      nearby.disconnect();
      cleanup?.();
      setReady(false);
    };
  }, [reduceMotion]);

  // The stage pins below the heading bar, whose height changes with screen width.
  React.useEffect(() => {
    const section = sectionRef.current;
    const bar = barRef.current;
    if (!section || !bar) return;
    const ro = new ResizeObserver(() => section.style.setProperty("--bar-h", `${bar.offsetHeight}px`));
    ro.observe(bar);
    return () => ro.disconnect();
  }, []);

  const highlight = ready && !reduceMotion;

  return (
    <section
      ref={sectionRef}
      className="bay relative pt-24 lg:pt-32"
      aria-labelledby="teardown-heading"
      data-nav="dark"
    >
      {/* The heading stays pinned under the navbar for the whole section; the strip
          above it hides content scrolling past in the gap around the floating navbar. */}
      <div
        ref={barRef}
        className="sticky top-20 z-20 bg-ink before:absolute before:inset-x-0 before:bottom-full before:h-20 before:bg-ink"
      >
        <div className="container mx-auto px-4 py-4 sm:px-6 lg:px-8">
          <h2
            id="teardown-heading"
            className="font-display text-3xl font-extrabold leading-none text-white sm:text-5xl"
          >
            Inside an inspection system
          </h2>
        </div>
      </div>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <p className="max-w-xl text-lg leading-relaxed text-ink-soft">
          Every layer, from optics to software, is engineered in-house. Scroll to take one apart.
        </p>
      </div>

      <div
        ref={trackRef}
        className={cn(
          "container relative mx-auto px-4 pb-24 pt-8 sm:px-6 lg:px-8 lg:pb-32",
          !failed && "lg:grid lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-12"
        )}
      >
        {!failed && (
          // Block layout below lg keeps the stage sticky across the whole step list.
          <div
            ref={stageRef}
            // Pinned just below the heading bar (--bar-h is its measured height).
            className="sticky z-10 h-[42svh] bg-ink lg:h-[calc(100svh_-_7rem_-_var(--bar-h,5.5rem))] lg:self-start lg:bg-transparent"
            style={{ top: "calc(5rem + var(--bar-h, 5.5rem))" }}
            aria-hidden
          >
            <div className="dot-field pointer-events-none absolute inset-0 opacity-30" />
            <canvas
              ref={canvasRef}
              className={cn(
                "relative block h-full w-full transition-opacity duration-700",
                ready ? "opacity-100" : "opacity-0"
              )}
            />
            <CameraView />
          </div>
        )}

        <ol ref={listRef} className="relative" role="list">
          {steps.map((step, i) => (
            <li
              key={step.label}
              className={cn(
                "flex min-h-[60svh] flex-col justify-center border-t border-white/10 py-10 transition-opacity duration-500 lg:min-h-[75svh]",
                highlight && i !== active && "opacity-40"
              )}
            >
              <p className="font-mono text-sm text-accent-logo">
                {String(i + 1).padStart(2, "0")} · {step.label.toUpperCase()}
              </p>
              <h3 className="font-wide mt-3 text-3xl font-bold leading-tight text-white sm:text-4xl">
                {step.title}
              </h3>
              <p className="mt-4 max-w-[46ch] text-lg leading-relaxed text-ink-soft">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/**
 * What the camera sees during the "Vision software" step: classical measurements first,
 * then the AI defect call, then the verdict. Driven by CSS variables the 3D loop sets,
 * so scrolling never re-renders React.
 */
function CameraView() {
  return (
    <div
      className="pointer-events-none absolute right-2 top-2 w-[min(280px,52%)] rounded-md border border-white/15 bg-ink/90 p-3 font-mono text-[10px] text-ink-soft sm:right-4 sm:top-4 sm:text-[11px]"
      style={{ opacity: "var(--panel, 0)" }}
    >
      <div className="flex justify-between">
        <span>CAMERA VIEW</span>
        <span>FRAME 0412</span>
      </div>
      <svg viewBox="0 0 280 176" className="mt-2 w-full" fill="none">
        <rect x="58" y="22" width="64" height="14" rx="2" fill="#78716c" />
        <rect x="52" y="36" width="76" height="110" rx="10" fill="#57534e" />
        <rect x="52" y="70" width="76" height="44" fill="#e7e5e4" />
        <path d="M98 78 l8 4 -3 5 9 3 -6 6 -10 -3 2 -6 -6 -3z" fill="#a8a29e" />

        <g style={{ opacity: "var(--classical, 0)" }} stroke="#14a49c" fill="#14a49c" fontSize="9">
          <path d="M52 158 H128 M52 153 v10 M128 153 v10" />
          <text x="90" y="173" textAnchor="middle" stroke="none">Ø 64.0 mm</text>
          <path d="M142 22 V146 M137 22 h10 M137 146 h10" />
          <text x="150" y="62" stroke="none">H 74.1 mm</text>
          <path d="M44 36 H136" strokeDasharray="3 3" />
          <text x="150" y="40" stroke="none">LID SEATED</text>
        </g>

        <g style={{ opacity: "var(--ai, 0)" }} stroke="#fb923c" fill="#fb923c" fontSize="9">
          <rect x="92" y="73" width="28" height="28" strokeWidth="2" fill="none" />
          <path d="M120 87 H200 V110" />
          <text x="150" y="124" stroke="none">AI: LABEL TEAR</text>
          <text x="150" y="136" stroke="none">CONFIDENCE 0.97</text>
        </g>
      </svg>
      <div className="mt-2 flex items-center justify-between">
        <span>RESULT</span>
        <span
          className="rounded-sm bg-[#fb923c] px-2 py-0.5 font-semibold text-ink"
          style={{ opacity: "var(--verdict, 0)" }}
        >
          REJECT
        </span>
      </div>
    </div>
  );
}
