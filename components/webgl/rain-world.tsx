"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { sceneState } from "@/lib/scene-state";
import {
  beadFragment,
  beadVertex,
  causticFragment,
  causticVertex,
  rainStreakFragment,
  rainStreakVertex,
  skyFragment,
  skyVertex,
} from "./shaders";

const CAMERA_KEYS = [
  { t: 0, pos: new THREE.Vector3(0.0, 0.12, 7.25), look: new THREE.Vector3(0.0, 0.05, 0) },
  { t: 0.28, pos: new THREE.Vector3(0.55, 0.18, 7.3), look: new THREE.Vector3(0.0, 0.04, 0) },
  { t: 0.56, pos: new THREE.Vector3(-0.55, 0.24, 7.35), look: new THREE.Vector3(0.0, 0.05, 0) },
  { t: 0.82, pos: new THREE.Vector3(0.0, 0.4, 7.2), look: new THREE.Vector3(0.0, 0.06, 0) },
  { t: 1, pos: new THREE.Vector3(0.08, 0.48, 7.4), look: new THREE.Vector3(0.0, 0.08, 0) },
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

function StudioReady() {
  useLayoutEffect(() => {
    sceneState.webglReady = true;
    return () => {
      sceneState.webglReady = false;
    };
  }, []);
  return null;
}

function CameraRig() {
  const targetPos = useRef(new THREE.Vector3());
  const targetLook = useRef(new THREE.Vector3());
  const currentLook = useRef(new THREE.Vector3(0, 0.05, 0));

  useFrame(({ camera }) => {
    const { pos, look } = lerpCamera(sceneState.scroll);
    // Gentle pointer parallax: the rain depth layers separate as the camera drifts.
    targetPos.current.set(
      pos.x + sceneState.pointerX * 0.32,
      pos.y - sceneState.pointerY * 0.2,
      pos.z,
    );
    targetLook.current.set(
      look.x + sceneState.pointerX * 0.06,
      look.y - sceneState.pointerY * 0.04,
      look.z,
    );

    camera.position.lerp(targetPos.current, 0.05);
    currentLook.current.lerp(targetLook.current, 0.05);
    camera.lookAt(currentLook.current);
  });

  return null;
}

function SkyBackdrop() {
  const mat = useRef<THREE.ShaderMaterial>(null);
  useFrame(({ clock }) => {
    if (mat.current) mat.current.uniforms.uTime.value = clock.elapsedTime;
  });

  return (
    <mesh position={[0, 0, -14]} scale={[34, 24, 1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={mat}
        vertexShader={skyVertex}
        fragmentShader={skyFragment}
        uniforms={{ uTime: { value: 0 } }}
        depthWrite={false}
      />
    </mesh>
  );
}

function CausticFloor() {
  const mat = useRef<THREE.ShaderMaterial>(null);
  useFrame(({ clock }) => {
    if (mat.current) {
      mat.current.uniforms.uTime.value = clock.elapsedTime;
      mat.current.uniforms.uSplash.value = sceneState.splashEnergy;
    }
  });

  return (
    <mesh position={[0, -2.6, -0.4]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[15, 15]} />
      <shaderMaterial
        ref={mat}
        vertexShader={causticVertex}
        fragmentShader={causticFragment}
        uniforms={{
          uTime: { value: 0 },
          uSplash: { value: 0 },
        }}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

function seeded(i: number, salt: number) {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const Z_FAR = -5;
const Z_NEAR = 1.5;
const FIELD_TOP = 6.2;
const FIELD_BOTTOM = -6.2;
const FIELD_HEIGHT = FIELD_TOP - FIELD_BOTTOM;
const FIELD_HALF_WIDTH = 9.2;

const STREAK_COUNT = 220;
const BEAD_COUNT = 108;

interface Streak {
  x: number;
  y: number;
  z: number;
  depth: number; // 0 far .. 1 near
  length: number;
  width: number;
  speed: number;
  sway: number;
  phase: number;
}

interface Bead {
  x: number;
  y: number;
  z: number;
  depth: number;
  radius: number;
  speed: number;
  drift: number;
  phase: number;
}

function depthOf(z: number) {
  return THREE.MathUtils.clamp((z - Z_FAR) / (Z_NEAR - Z_FAR), 0, 1);
}

function buildStreaks(): Streak[] {
  const list: Streak[] = [];
  for (let i = 0; i < STREAK_COUNT; i += 1) {
    // Bias slightly toward the middle/back so foreground streaks stay sparse and airy.
    const z = THREE.MathUtils.lerp(Z_FAR, Z_NEAR, Math.pow(seeded(i, 3), 1.25));
    const depth = depthOf(z);
    list.push({
      x: (seeded(i, 1) * 2 - 1) * FIELD_HALF_WIDTH,
      y: THREE.MathUtils.lerp(FIELD_BOTTOM, FIELD_TOP, seeded(i, 2)),
      z,
      depth,
      length: THREE.MathUtils.lerp(0.32, 1.05, depth) * (0.75 + seeded(i, 4) * 0.5),
      width: THREE.MathUtils.lerp(0.011, 0.024, depth) * (0.85 + seeded(i, 5) * 0.3),
      speed: THREE.MathUtils.lerp(1.1, 3.4, depth) * (0.85 + seeded(i, 6) * 0.3),
      sway: 0.02 + seeded(i, 7) * 0.05,
      phase: seeded(i, 8) * Math.PI * 2,
    });
  }
  return list;
}

function buildBeads(): Bead[] {
  const list: Bead[] = [];
  for (let i = 0; i < BEAD_COUNT; i += 1) {
    const z = THREE.MathUtils.lerp(Z_FAR, Z_NEAR, Math.pow(seeded(i, 23), 1.35));
    const depth = depthOf(z);
    list.push({
      x: (seeded(i, 21) * 2 - 1) * FIELD_HALF_WIDTH,
      y: THREE.MathUtils.lerp(FIELD_BOTTOM, FIELD_TOP, seeded(i, 22)),
      z,
      depth,
      // Genuinely small: 0.025 (far) .. 0.09 (near) world units.
      radius: Math.min(0.09, THREE.MathUtils.lerp(0.03, 0.09, depth) * (0.85 + seeded(i, 24) * 0.2)),
      speed: THREE.MathUtils.lerp(0.22, 0.85, depth) * (0.8 + seeded(i, 25) * 0.4),
      drift: (seeded(i, 26) - 0.5) * 0.08,
      phase: seeded(i, 27) * Math.PI * 2,
    });
  }
  return list;
}

function wrapY(y: number) {
  let v = y;
  while (v < FIELD_BOTTOM) v += FIELD_HEIGHT;
  while (v > FIELD_TOP) v -= FIELD_HEIGHT;
  return v;
}

function FineRain() {
  const streakMesh = useRef<THREE.InstancedMesh>(null);
  const beadMesh = useRef<THREE.InstancedMesh>(null);

  const streaks = useMemo(() => buildStreaks(), []);
  const beads = useMemo(() => buildBeads(), []);

  const streakGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(1, 1, 1, 1);
    const opacity = new Float32Array(STREAK_COUNT);
    const tint = new Float32Array(STREAK_COUNT);
    for (let i = 0; i < STREAK_COUNT; i += 1) {
      // Tasteful low opacity: 0.16 far .. 0.38 near.
      opacity[i] = THREE.MathUtils.lerp(0.2, 0.38, streaks[i].depth) * (0.88 + seeded(i, 9) * 0.12);
      tint[i] = seeded(i, 10);
    }
    geo.setAttribute("aOpacity", new THREE.InstancedBufferAttribute(opacity, 1));
    geo.setAttribute("aTint", new THREE.InstancedBufferAttribute(tint, 1));
    return geo;
  }, [streaks]);

  const beadGeo = useMemo(() => {
    const geo = new THREE.SphereGeometry(1, 18, 14);
    const opacity = new Float32Array(BEAD_COUNT);
    const soft = new Float32Array(BEAD_COUNT);
    for (let i = 0; i < BEAD_COUNT; i += 1) {
      opacity[i] = THREE.MathUtils.lerp(0.3, 0.58, beads[i].depth);
      soft[i] = 1 - beads[i].depth;
    }
    geo.setAttribute("aOpacity", new THREE.InstancedBufferAttribute(opacity, 1));
    geo.setAttribute("aSoft", new THREE.InstancedBufferAttribute(soft, 1));
    return geo;
  }, [beads]);

  useLayoutEffect(() => {
    return () => {
      streakGeo.dispose();
      beadGeo.dispose();
    };
  }, [streakGeo, beadGeo]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const flow = useRef(0);
  const beadFlow = useRef(0);
  const breeze = useRef(0);
  const speedBoost = useRef(1);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const t = sceneState.reducedMotion ? 0 : clock.elapsedTime;

    sceneState.splashEnergy = Math.max(0, sceneState.splashEnergy - dt * 1.25);
    sceneState.velocity *= Math.pow(0.06, dt);

    const scrollEnergy = sceneState.reducedMotion
      ? 0
      : Math.min(1.6, Math.abs(sceneState.velocity) * 0.06 + sceneState.splashEnergy);
    speedBoost.current = THREE.MathUtils.lerp(speedBoost.current, 1 + scrollEnergy * 0.9, 0.06);

    const motion = sceneState.reducedMotion ? 0.25 : 1;
    flow.current += dt * speedBoost.current * motion;
    beadFlow.current += dt * speedBoost.current * motion;

    // Gentle breeze ~6-8 degrees, leaning a touch more while scrolling.
    const breezeTarget =
      THREE.MathUtils.degToRad(7) +
      THREE.MathUtils.clamp(sceneState.velocity * 0.004, -0.05, 0.05) +
      Math.sin(t * 0.23) * 0.012 +
      sceneState.pointerX * 0.01;
    breeze.current = THREE.MathUtils.lerp(breeze.current, breezeTarget, 0.04);
    const tilt = breeze.current;

    if (streakMesh.current) {
      for (let i = 0; i < STREAK_COUNT; i += 1) {
        const s = streaks[i];
        const fall = flow.current * s.speed;
        const y = wrapY(s.y - fall);
        // Whisper of lateral sway in the breeze.
        const x = s.x + Math.sin(t * 0.6 + s.phase) * s.sway;
        dummy.position.set(x, y, s.z);
        dummy.rotation.set(0, 0, tilt);
        const stretch = 1 + Math.min(0.6, (speedBoost.current - 1) * 0.5);
        dummy.scale.set(s.width, s.length * stretch, 1);
        dummy.updateMatrix();
        streakMesh.current.setMatrixAt(i, dummy.matrix);
      }
      streakMesh.current.instanceMatrix.needsUpdate = true;
    }

    if (beadMesh.current) {
      for (let i = 0; i < BEAD_COUNT; i += 1) {
        const b = beads[i];
        const y = wrapY(b.y - beadFlow.current * b.speed);
        const x = b.x + Math.sin(t * 0.45 + b.phase) * 0.06 + b.drift * t * 0.3 - Math.tan(tilt) * (FIELD_TOP - y) * 0.12;
        dummy.position.set(x, y, b.z);
        dummy.rotation.set(0, 0, 0);
        // Slightly elongated teardrop silhouette.
        dummy.scale.set(b.radius, b.radius * 1.22, b.radius);
        dummy.updateMatrix();
        beadMesh.current.setMatrixAt(i, dummy.matrix);
      }
      beadMesh.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <instancedMesh ref={streakMesh} args={[streakGeo, undefined, STREAK_COUNT]} frustumCulled={false}>
        <shaderMaterial
          vertexShader={rainStreakVertex}
          fragmentShader={rainStreakFragment}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </instancedMesh>
      <instancedMesh ref={beadMesh} args={[beadGeo, undefined, BEAD_COUNT]} frustumCulled={false}>
        <shaderMaterial
          vertexShader={beadVertex}
          fragmentShader={beadFragment}
          transparent
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
}

export function RainWorld() {
  return (
    <div className="webgl-stage" data-webgl="active" aria-hidden="true">
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0.0, 0.12, 7.25], fov: 38, near: 0.1, far: 60 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <StudioReady />
        <CameraRig />
        <SkyBackdrop />
        <CausticFloor />
        <FineRain />
      </Canvas>
    </div>
  );
}
