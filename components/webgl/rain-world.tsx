"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { sceneState, syncSceneFromDom } from "@/lib/scene-state";
import { glassFragment, glassVertex, skyFragment, skyVertex } from "./shaders";

const CAMERA_KEYS = [
  { t: 0, pos: new THREE.Vector3(0.04, 0.06, 7.7), look: new THREE.Vector3(0.12, 0.02, 0) },
  { t: 0.28, pos: new THREE.Vector3(-0.08, 0.12, 7.85), look: new THREE.Vector3(-0.12, 0.04, 0) },
  { t: 0.52, pos: new THREE.Vector3(0.08, 0.14, 7.8), look: new THREE.Vector3(0.12, 0.04, 0) },
  { t: 0.78, pos: new THREE.Vector3(0.0, 0.28, 8.2), look: new THREE.Vector3(0.0, 0.06, 0) },
  { t: 1, pos: new THREE.Vector3(0.04, 0.36, 8.45), look: new THREE.Vector3(0.0, 0.08, 0) },
];

function lerpCamera(progress: number) {
  const p = THREE.MathUtils.clamp(progress, 0, 1);
  let i = 0;
  while (i < CAMERA_KEYS.length - 2 && p > CAMERA_KEYS[i + 1].t) i += 1;
  const a = CAMERA_KEYS[i];
  const b = CAMERA_KEYS[i + 1];
  const local = THREE.MathUtils.clamp((p - a.t) / Math.max(0.0001, b.t - a.t), 0, 1);
  const eased = local * local * (3 - 2 * local);
  return {
    pos: new THREE.Vector3().lerpVectors(a.pos, b.pos, eased),
    look: new THREE.Vector3().lerpVectors(a.look, b.look, eased),
  };
}

function seeded(i: number, salt: number) {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function createTeardropGeometry(scale = 1, radialSegments = 40, heightSegments = 32) {
  const pts: THREE.Vector2[] = [];
  const belly = 0.98 * scale;
  for (let i = 0; i <= heightSegments; i += 1) {
    const t = i / heightSegments;
    const y = THREE.MathUtils.lerp(-1.18, 1.86, t) * scale;
    const rise = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.56)), 0.9);
    const taper = Math.pow(1 - t, 0.62);
    const tipRound = t > 0.9 ? THREE.MathUtils.smoothstep(1 - t, 0, 0.1) : 1;
    const r = Math.max(0.0004, belly * rise * taper * tipRound);
    pts.push(new THREE.Vector2(i === 0 || i === heightSegments ? 0.0004 : r, y));
  }
  const geo = new THREE.LatheGeometry(pts, radialSegments);
  geo.computeVertexNormals();
  return geo;
}

function placeGeometry(
  geometry: THREE.BufferGeometry,
  position?: [number, number, number],
  rotation?: [number, number, number],
  scale?: [number, number, number] | number,
) {
  const geo = geometry.clone();
  if (scale !== undefined) {
    if (typeof scale === "number") geo.scale(scale, scale, scale);
    else geo.scale(scale[0], scale[1], scale[2]);
  }
  if (rotation) {
    geo.rotateX(rotation[0]);
    geo.rotateY(rotation[1]);
    geo.rotateZ(rotation[2]);
  }
  if (position) geo.translate(position[0], position[1], position[2]);
  return geo;
}

function mergePlaced(parts: THREE.BufferGeometry[]) {
  const merged = mergeGeometries(parts, false);
  parts.forEach((part) => part.dispose());
  if (!merged) throw new Error("Failed to merge glass geometry");
  merged.computeVertexNormals();
  return merged;
}

function glassUniforms(tint: string, attenuation: string, thickness: number, opacity: number, wobble: number) {
  return {
    uTime: { value: 0 },
    uThickness: { value: thickness },
    uOpacity: { value: opacity },
    uWobble: { value: wobble },
    uTint: { value: new THREE.Color(tint) },
    uAttenuation: { value: new THREE.Color(attenuation) },
  };
}

function LiquidGlass({
  tint = "#eef6ff",
  thickness = 1.2,
  attenuation = "#3B82F6",
  opacity = 0.94,
  wobble = 1,
}: {
  tint?: string;
  thickness?: number;
  attenuation?: string;
  opacity?: number;
  wobble?: number;
}) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(
    () => glassUniforms(tint, attenuation, thickness, opacity, wobble),
    [tint, attenuation, thickness, opacity, wobble],
  );

  useFrame(({ clock }) => {
    if (!mat.current) return;
    mat.current.uniforms.uTime.value = sceneState.reducedMotion ? 0 : clock.elapsedTime;
  });

  return (
    <shaderMaterial
      ref={mat}
      vertexShader={glassVertex}
      fragmentShader={glassFragment}
      uniforms={uniforms}
      transparent
      depthWrite
    />
  );
}

function StudioReady() {
  useLayoutEffect(() => {
    sceneState.webglReady = true;
    return () => {
      sceneState.webglReady = false;
    };
  }, []);
  return null;
}

function SceneSync() {
  const lastY = useRef(0);

  useFrame(() => {
    const y = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const delta = y - lastY.current;
    lastY.current = y;
    sceneState.scroll = Math.min(1, Math.max(0, y / maxScroll));
    sceneState.velocity *= 0.86;
    if (Math.abs(delta) > 0.2) {
      sceneState.velocity = Math.max(-60, Math.min(60, delta * 0.45));
      sceneState.spinTarget += delta * 0.0055;
      sceneState.splashEnergy = Math.min(1.6, sceneState.splashEnergy + Math.abs(delta) * 0.014);
    }
    sceneState.splashEnergy = Math.max(0, sceneState.splashEnergy - 0.02);
    syncSceneFromDom();
  });

  return null;
}

function DemandInvalidator({ active }: { active: boolean }) {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    if (!active) return;
    const kick = () => invalidate();
    kick();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    return () => {
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
    };
  }, [active, invalidate]);

  return null;
}

function CameraRig() {
  const targetPos = useRef(new THREE.Vector3());
  const targetLook = useRef(new THREE.Vector3());
  const currentLook = useRef(new THREE.Vector3(0.12, 0.02, 0));

  useFrame(({ camera }) => {
    const { pos, look } = lerpCamera(sceneState.scroll);
    targetPos.current.set(
      pos.x + sceneState.pointerX * 0.22,
      pos.y - sceneState.pointerY * 0.12,
      pos.z,
    );
    targetLook.current.set(
      look.x + sceneState.pointerX * 0.06,
      look.y - sceneState.pointerY * 0.04,
      look.z,
    );
    camera.position.lerp(targetPos.current, 0.055);
    currentLook.current.lerp(targetLook.current, 0.055);
    camera.lookAt(currentLook.current);
  });

  return null;
}

function SkyBackdrop() {
  const mat = useRef<THREE.ShaderMaterial>(null);
  useFrame(({ clock }) => {
    if (!mat.current) return;
    mat.current.uniforms.uTime.value = sceneState.reducedMotion ? 0 : clock.elapsedTime;
    mat.current.uniforms.uScroll.value = sceneState.scroll;
    mat.current.uniforms.uPointer.value.set(sceneState.pointerX, sceneState.pointerY);
    mat.current.uniforms.uDive.value = sceneState.morphDive;
    mat.current.uniforms.uLens.value = sceneState.morphLens;
  });

  return (
    <mesh position={[0, 0, -14]} scale={[36, 24, 1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={mat}
        vertexShader={skyVertex}
        fragmentShader={skyFragment}
        uniforms={{
          uTime: { value: 0 },
          uScroll: { value: 0 },
          uPointer: { value: new THREE.Vector2() },
          uDive: { value: 0 },
          uLens: { value: 0 },
        }}
        depthWrite={false}
      />
    </mesh>
  );
}

function logoOffset() {
  const mobile = sceneState.mobile;
  if (sceneState.focus === "dive") return { x: mobile ? 0.92 : -3.16, y: mobile ? -1.28 : 1.62 };
  if (sceneState.focus === "lens") return { x: mobile ? 0.92 : 3.16, y: mobile ? -1.28 : 1.62 };
  return { x: mobile ? 0.68 : 3.02, y: mobile ? 1.86 : 1.08 };
}

function logoScale() {
  if (!sceneState.mobile) return sceneState.focus === "hero" ? 0.5 : 0.36;
  return 0.14;
}

function formedWeight() {
  const rain = sceneState.morphRain;
  return {
    rain,
    studio: sceneState.morphStudio * (1 - rain),
    dive: sceneState.morphDive * (1 - rain),
    lens: sceneState.morphLens * (1 - rain),
  };
}

const DROPLET_COUNT_DESKTOP = 48;
const DROPLET_COUNT_MOBILE = 28;

function MicroDroplets({ count }: { count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const mat = useRef<THREE.ShaderMaterial>(null);
  const field = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const ring = 1.22 + (i % 4) * 0.08;
      const angle = (i / count) * Math.PI * 2 + seeded(i, 9) * 0.28;
      const side = seeded(i, 4) > 0.5 ? 1 : -1;
      return {
        rainX: i % 3 === 0 ? side * THREE.MathUtils.lerp(2.4, 8.4, seeded(i, 1)) : (seeded(i, 11) * 2 - 1) * 8.4,
        rainY: (seeded(i, 12) * 2 - 1) * 7.2,
        rainZ: -3.8 + seeded(i, 13) * 4.4,
        speed: 0.7 + seeded(i, 14) * 1.2,
        scale: 0.026 + seeded(i, 15) * 0.026,
        angle,
        ring,
        lift: (seeded(i, 16) - 0.5) * 0.28,
        seed: seeded(i, 17),
      };
    });
  }, [count]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const flow = useRef(0);
  const smooth = useRef({ studio: 1, dive: 0, lens: 0, rain: 0 });
  const offset = useRef({ x: 3.02, y: 1.08 });
  const uniforms = useMemo(() => glassUniforms("#dbeafe", "#2563EB", 0.55, 0.9, 0), []);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const ease = sceneState.reducedMotion ? 1 : 1 - Math.exp(-dt * 4.6);
    const weights = formedWeight();
    smooth.current.studio = THREE.MathUtils.lerp(smooth.current.studio, weights.studio, ease);
    smooth.current.dive = THREE.MathUtils.lerp(smooth.current.dive, weights.dive, ease);
    smooth.current.lens = THREE.MathUtils.lerp(smooth.current.lens, weights.lens, ease);
    smooth.current.rain = THREE.MathUtils.lerp(smooth.current.rain, weights.rain, ease);
    const next = logoOffset();
    offset.current.x = THREE.MathUtils.lerp(offset.current.x, next.x, ease);
    offset.current.y = THREE.MathUtils.lerp(offset.current.y, next.y, ease);

    const formed = Math.min(1, smooth.current.studio + smooth.current.dive + smooth.current.lens);
    const morph = formed * formed * (3 - 2 * formed);
    flow.current += dt * (sceneState.reducedMotion ? 0.2 : 1);
    if (!mesh.current) return;
    const t = sceneState.reducedMotion ? 0 : clock.elapsedTime;
    const scale = logoScale();

    for (let i = 0; i < count; i += 1) {
      const drop = field[i];
      let rainY = drop.rainY - flow.current * drop.speed;
      rainY = ((((rainY + 8) % 16) + 16) % 16) - 8;
      const rainX = drop.rainX + Math.sin(t * 0.4 + drop.seed * 6.28) * 0.06;
      const orbitAngle = drop.angle + t * 0.26;
      const orbitX = offset.current.x + Math.cos(orbitAngle) * drop.ring * scale * 1.42;
      const orbitY = offset.current.y + Math.sin(orbitAngle) * drop.ring * scale * 1.42 + drop.lift * scale;
      const orbitZ = 0.58 + Math.sin(orbitAngle * 1.4) * 0.14;
      dummy.position.set(
        THREE.MathUtils.lerp(rainX, orbitX, morph),
        THREE.MathUtils.lerp(rainY, orbitY, morph),
        THREE.MathUtils.lerp(drop.rainZ, orbitZ, morph),
      );
      const bead = THREE.MathUtils.lerp(drop.scale * 1.08, drop.scale * 0.96, morph);
      dummy.scale.set(bead, bead * THREE.MathUtils.lerp(1.32, 1.04, morph), bead);
      dummy.rotation.set(0.16, orbitAngle, 0.08);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mat.current) mat.current.uniforms.uTime.value = t;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 8, 6]} />
      <shaderMaterial
        ref={mat}
        vertexShader={glassVertex}
        fragmentShader={glassFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </instancedMesh>
  );
}

function GlassEmblems() {
  const studio = useRef<THREE.Group>(null);
  const dive = useRef<THREE.Group>(null);
  const lens = useRef<THREE.Group>(null);
  const dropGeo = useMemo(() => createTeardropGeometry(0.92, 40, 32), []);
  const diveGeo = useMemo(() => {
    const ring = new THREE.TorusGeometry(0.98, 0.155, 20, 36);
    const drop = createTeardropGeometry(0.52, 32, 24);
    const wave = new THREE.CapsuleGeometry(0.042, 0.2, 4, 10);
    const merged = mergePlaced([
      placeGeometry(ring),
      placeGeometry(drop, [0, -0.04, 0.12]),
      placeGeometry(wave, [-0.14, -0.18, 0.28], [0, 0, 0.55]),
      placeGeometry(wave, [0.02, -0.12, 0.28], [0, 0, 0.42], [1, 1.35, 1]),
      placeGeometry(wave, [0.18, -0.16, 0.28], [0, 0, 0.5]),
    ]);
    ring.dispose();
    drop.dispose();
    wave.dispose();
    return merged;
  }, []);
  const lensGeo = useMemo(() => {
    const outer = new THREE.TorusGeometry(0.9, 0.145, 20, 36);
    const inner = new THREE.TorusGeometry(0.54, 0.1, 16, 28);
    const crescent = new THREE.TorusGeometry(0.9, 0.145, 12, 16, Math.PI * 0.5);
    const bead = new THREE.SphereGeometry(0.12, 12, 10);
    const merged = mergePlaced([
      placeGeometry(outer),
      placeGeometry(inner),
      placeGeometry(crescent, undefined, [0, 0, -0.7]),
      placeGeometry(bead, [0.14, 0.18, 0.16]),
    ]);
    outer.dispose();
    inner.dispose();
    crescent.dispose();
    bead.dispose();
    return merged;
  }, []);

  useLayoutEffect(() => {
    return () => {
      dropGeo.dispose();
      diveGeo.dispose();
      lensGeo.dispose();
    };
  }, [dropGeo, diveGeo, lensGeo]);

  useFrame(({ clock }) => {
    const t = sceneState.reducedMotion ? 0 : clock.elapsedTime;
    const weights = formedWeight();
    const offset = logoOffset();
    const scale = logoScale();

    if (studio.current) {
      studio.current.visible = weights.studio > 0.04;
      studio.current.rotation.y = t * 0.16 + sceneState.pointerX * 0.16;
      studio.current.rotation.z = Math.sin(t * 0.32) * 0.035;
      studio.current.position.set(offset.x, offset.y + Math.sin(t * 0.8) * 0.045, 0.64);
      studio.current.scale.setScalar(scale);
    }
    if (dive.current) {
      dive.current.visible = weights.dive > 0.04;
      dive.current.rotation.y = t * 0.12 + sceneState.pointerX * 0.12;
      dive.current.rotation.x = 0.06;
      dive.current.position.set(offset.x, offset.y + Math.sin(t * 0.7) * 0.04, 0.64);
      dive.current.scale.setScalar(scale);
    }
    if (lens.current) {
      lens.current.visible = weights.lens > 0.04;
      lens.current.rotation.y = t * 0.1 + sceneState.pointerX * 0.12;
      lens.current.rotation.x = 0.08;
      lens.current.position.set(offset.x, offset.y + Math.sin(t * 0.75) * 0.04, 0.64);
      lens.current.scale.setScalar(scale);
    }
  });

  return (
    <group>
      <group ref={studio}>
        <mesh geometry={dropGeo}>
          <LiquidGlass tint="#eef6ff" thickness={1.45} attenuation="#2563EB" />
        </mesh>
      </group>
      <group ref={dive}>
        <mesh geometry={diveGeo}>
          <LiquidGlass tint="#eef6ff" thickness={0.95} attenuation="#1D4ED8" />
        </mesh>
      </group>
      <group ref={lens}>
        <mesh geometry={lensGeo}>
          <LiquidGlass tint="#eef6ff" thickness={0.92} attenuation="#2563EB" />
        </mesh>
      </group>
    </group>
  );
}

function pixelRatio(mobile: boolean) {
  if (typeof window === "undefined") return 1;
  return Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5);
}

export function RainWorld() {
  const [mobile, setMobile] = useState(false);
  const [dpr, setDpr] = useState(1);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      const isMobile = window.innerWidth < 768;
      sceneState.mobile = isMobile;
      sceneState.reducedMotion = motion.matches;
      setMobile(isMobile);
      setDpr(pixelRatio(isMobile));
      setReduced(motion.matches);
      setPaused(document.hidden || motion.matches);
    };
    const onPointer = (event: PointerEvent) => {
      sceneState.pointerX = (event.clientX / window.innerWidth) * 2 - 1;
      sceneState.pointerY = (event.clientY / window.innerHeight) * 2 - 1;
    };
    const onVisibility = () => {
      setPaused(document.hidden || motion.matches);
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    motion.addEventListener("change", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", update);
    };
  }, []);

  const droplets = mobile ? DROPLET_COUNT_MOBILE : DROPLET_COUNT_DESKTOP;
  const demand = paused || reduced;

  return (
    <div className="webgl-stage" data-webgl="active" aria-hidden="true">
      <Canvas
        dpr={dpr}
        frameloop={demand ? "demand" : "always"}
        camera={{ position: [0.04, 0.06, 7.7], fov: 38, near: 0.1, far: 60 }}
        gl={{
          antialias: !mobile,
          alpha: false,
          powerPreference: "high-performance",
          stencil: false,
          depth: true,
        }}
        onCreated={({ gl }) => {
          gl.setClearColor("#F4F7FB", 1);
          gl.outputColorSpace = THREE.SRGBColorSpace;
          const canvas = gl.domElement;
          (window as Window & { __rainyRenderer?: THREE.WebGLRenderer }).__rainyRenderer = gl;
          const onLost = (event: Event) => {
            event.preventDefault();
            sceneState.webglReady = false;
          };
          canvas.addEventListener("webglcontextlost", onLost, false);
        }}
      >
        <StudioReady />
        <SceneSync />
        <DemandInvalidator active={demand && !paused} />
        <CameraRig />
        <SkyBackdrop />
        <MicroDroplets count={droplets} />
        <GlassEmblems />
      </Canvas>
    </div>
  );
}
