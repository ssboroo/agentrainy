"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { sceneState } from "@/lib/scene-state";
import {
  causticFragment,
  causticVertex,
  dropletFragment,
  dropletRimFragment,
  dropletRimVertex,
  dropletVertex,
  ringFragment,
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

const envState: { cube: THREE.CubeTexture | null } = { cube: null };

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

function makeStudioCubeTexture(): THREE.CubeTexture {
  const size = 128;
  // Architectural white/alabaster studio softboxes with ultra-subtle glacier ice tint
  const faces = [
    ["#ffffff", "#eef6fd", "#dbeeff"],
    ["#fbfdff", "#e8f3fc", "#d4ebfc"],
    ["#ffffff", "#f2f8fe", "#e2f1fc"],
    ["#e6f1fa", "#f4f9fe", "#dceefa"],
    ["#ffffff", "#edf6fd", "#cfe7fb"],
    ["#f6fbff", "#e5f1fb", "#d6ecfc"],
  ];

  const canvases = faces.map(([top, mid, accent]) => {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0, top);
      grad.addColorStop(0.56, mid);
      grad.addColorStop(1, "#edf5fc");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Crisp studio softbox reflection strip
      ctx.fillStyle = "rgba(255,255,255,0.96)";
      ctx.beginPath();
      ctx.ellipse(size * 0.28, size * 0.22, size * 0.22, size * 0.08, -0.32, 0, Math.PI * 2);
      ctx.fill();

      // Subtle pale architectural sky bounce
      const glow = ctx.createRadialGradient(
        size * 0.74,
        size * 0.68,
        2,
        size * 0.74,
        size * 0.68,
        size * 0.42,
      );
      glow.addColorStop(0, accent);
      glow.addColorStop(1, "rgba(219,238,255,0)");
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, size, size);
      ctx.globalAlpha = 1;
    }
    return canvas;
  });

  const tex = new THREE.CubeTexture(canvases);
  tex.needsUpdate = true;
  return tex;
}

function createTeardropGeometry(scale = 1, radialSegments = 96, heightSegments = 80): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= heightSegments; i += 1) {
    const t = i / heightSegments;
    const y = THREE.MathUtils.lerp(-1.65, 2.05, t) * scale;
    const belly = Math.sin(Math.PI * Math.pow(t, 0.76));
    const taper = Math.pow(1 - t, 0.52);
    const r = Math.max(0.0008, belly * taper * 1.98 * scale);
    pts.push(new THREE.Vector2(i === 0 || i === heightSegments ? 0.0005 : r, y));
  }
  const geo = new THREE.LatheGeometry(pts, radialSegments);
  geo.computeVertexNormals();
  return geo;
}

function StudioEnv() {
  useLayoutEffect(() => {
    const tex = makeStudioCubeTexture();
    envState.cube = tex;
    sceneState.webglReady = true;
    return () => {
      tex.dispose();
      envState.cube = null;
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
    targetPos.current.set(
      pos.x + sceneState.pointerX * 0.18,
      pos.y - sceneState.pointerY * 0.12,
      pos.z,
    );
    targetLook.current.set(
      look.x + sceneState.pointerX * 0.08,
      look.y - sceneState.pointerY * 0.06,
      look.z,
    );

    camera.position.lerp(targetPos.current, 0.07);
    currentLook.current.lerp(targetLook.current, 0.07);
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

interface SplashParticle {
  angle: number;
  elev: number;
  baseRadius: number;
  orbitSpeed: number;
  burstSpeed: number;
  size: number;
  phase: number;
  burstDist: number;
  burstVel: number;
  yOffset: number;
  yVel: number;
  isAmbient: boolean;
}

function seeded(i: number, salt: number) {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const SPLASH_COUNT = 120;

function GiantRainyDroplet() {
  const group = useRef<THREE.Group>(null);
  const dropletMat = useRef<THREE.ShaderMaterial>(null);
  const rimMat = useRef<THREE.ShaderMaterial>(null);
  const splashMesh = useRef<THREE.InstancedMesh>(null);
  const ring1 = useRef<THREE.Mesh>(null);
  const ring2 = useRef<THREE.Mesh>(null);
  const ring1Mat = useRef<THREE.ShaderMaterial>(null);
  const ring2Mat = useRef<THREE.ShaderMaterial>(null);

  const smoothSpin = useRef(0);
  const smoothSplash = useRef(0);
  const ringPhase = useRef(0);

  const fallbackEnv = useMemo(() => new THREE.CubeTexture(), []);
  const mainGeo = useMemo(() => createTeardropGeometry(1.0, 96, 80), []);
  const rimGeo = useMemo(() => createTeardropGeometry(1.014, 64, 48), []);
  const miniDropGeo = useMemo(() => createTeardropGeometry(0.028, 14, 10), []);

  const particlesRef = useRef<SplashParticle[] | null>(null);
  if (particlesRef.current === null) {
    const list: SplashParticle[] = [];
    for (let i = 0; i < SPLASH_COUNT; i += 1) {
      const isAmbient = i < 36;
      list.push({
        angle: seeded(i, 1) * Math.PI * 2,
        elev: (seeded(i, 2) - 0.52) * 2.1,
        baseRadius: isAmbient ? 1.9 + seeded(i, 3) * 1.5 : 1.15 + seeded(i, 3) * 0.45,
        orbitSpeed: (0.22 + seeded(i, 4) * 0.52) * (seeded(i, 5) > 0.5 ? 1 : -1),
        burstSpeed: 1.6 + seeded(i, 6) * 3.2,
        size: isAmbient ? 0.35 + seeded(i, 7) * 0.55 : 0.3 + seeded(i, 7) * 0.7,
        phase: seeded(i, 8) * Math.PI * 2,
        burstDist: 0,
        burstVel: 0,
        yOffset: 0,
        yVel: 0,
        isAmbient,
      });
    }
    particlesRef.current = list;
  }

  const dummyRef = useRef<THREE.Object3D | null>(null);
  if (dummyRef.current === null) {
    dummyRef.current = new THREE.Object3D();
  }

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const t = sceneState.reducedMotion ? 0 : clock.elapsedTime;

    sceneState.splashEnergy = Math.max(0, sceneState.splashEnergy - dt * 1.25);
    sceneState.velocity *= Math.pow(0.06, dt);

    const targetSplash = sceneState.reducedMotion ? 0 : sceneState.splashEnergy;
    smoothSplash.current = THREE.MathUtils.lerp(smoothSplash.current, targetSplash, 0.14);

    const scrollAngle = sceneState.scroll * Math.PI * 4.2 + sceneState.spinTarget;
    smoothSpin.current = THREE.MathUtils.lerp(smoothSpin.current, scrollAngle, 0.08);

    if (dropletMat.current) {
      dropletMat.current.uniforms.uTime.value = t;
      dropletMat.current.uniforms.uSplash.value = smoothSplash.current;
      if (envState.cube) dropletMat.current.uniforms.uEnv.value = envState.cube;
    }

    if (rimMat.current) {
      rimMat.current.uniforms.uTime.value = t;
      rimMat.current.uniforms.uSplash.value = smoothSplash.current;
    }

    if (group.current) {
      // Gracefully centered behind the Hero composition, then gliding subtly across sections
      const focusX =
        sceneState.focus === "hero"
          ? 0.0
          : sceneState.focus === "dive"
            ? -1.25
            : sceneState.focus === "lens"
              ? 1.25
              : 0.0;
      const focusY = sceneState.focus === "hero" ? 0.16 : 0.04;
      const focusScale =
        sceneState.focus === "hero"
          ? 1.22
          : sceneState.focus === "download" || sceneState.focus === "price"
            ? 1.12
            : 1.06;

      const breathing = 1 + Math.sin(t * 0.95) * 0.014 + smoothSplash.current * 0.032;
      const nextScale = THREE.MathUtils.lerp(group.current.scale.x, focusScale * breathing, 0.06);
      group.current.scale.setScalar(nextScale);

      group.current.position.x = THREE.MathUtils.lerp(group.current.position.x, focusX, 0.05);
      group.current.position.y = THREE.MathUtils.lerp(
        group.current.position.y,
        focusY + Math.sin(t * 0.75) * 0.09 - smoothSplash.current * 0.05,
        0.08,
      );
      group.current.position.z = THREE.MathUtils.lerp(
        group.current.position.z,
        sceneState.focus === "hero" ? -0.95 : -0.75,
        0.05,
      );

      group.current.rotation.y = t * 0.24 + smoothSpin.current + sceneState.pointerX * 0.18;
      const bankTilt = THREE.MathUtils.clamp(sceneState.velocity * 0.015, -0.28, 0.28);
      group.current.rotation.z = THREE.MathUtils.lerp(
        group.current.rotation.z,
        bankTilt + Math.sin(t * 0.5) * 0.035,
        0.07,
      );
      group.current.rotation.x = THREE.MathUtils.lerp(
        group.current.rotation.x,
        Math.abs(bankTilt) * 0.35 + sceneState.pointerY * 0.1,
        0.07,
      );
    }

    // Update delicate crystal-clear water micro-droplets flung outward on scroll
    if (splashMesh.current && particlesRef.current && dummyRef.current) {
      const dummy = dummyRef.current;
      const splash = smoothSplash.current;

      for (let i = 0; i < SPLASH_COUNT; i += 1) {
        const p = particlesRef.current[i];

        if (!p.isAmbient) {
          if (splash > 0.08 && p.burstDist < 0.08 && seeded(i, Math.floor(t * 10)) < splash * 0.48) {
            p.burstVel = p.burstSpeed * (0.45 + splash * 0.85);
            p.yVel = (seeded(i, 11) - 0.35) * 2.1 * splash;
          }

          if (p.burstDist > 0.001 || p.burstVel > 0.001) {
            p.burstDist += p.burstVel * dt;
            p.burstVel *= Math.pow(0.28, dt);
            p.yVel -= 2.4 * dt;
            p.yOffset += p.yVel * dt;

            if (p.burstDist > 3.1 || p.yOffset < -2.2) {
              p.burstDist = 0;
              p.burstVel = 0;
              p.yOffset = 0;
              p.yVel = 0;
            }
          }
        }

        const theta = p.angle + t * p.orbitSpeed + smoothSpin.current * (p.isAmbient ? 0.32 : 0.65);
        const radius = p.baseRadius + p.burstDist + (p.isAmbient ? Math.sin(t * 0.85 + p.phase) * 0.14 : 0);
        const x = Math.cos(theta) * radius;
        const z = Math.sin(theta) * radius;
        const y = p.elev + p.yOffset + Math.sin(t * 1.1 + p.phase) * 0.1;

        dummy.position.set(x, y, z);

        const stretch = p.isAmbient ? 1.0 : 1.0 + Math.min(0.95, p.burstVel * 0.25);
        const fade = p.isAmbient
          ? 0.55 + Math.sin(t * 1.3 + p.phase) * 0.18
          : p.burstDist > 0.01
            ? Math.max(0.01, (1 - p.burstDist / 3.1) * 0.9)
            : 0.001;

        dummy.scale.set(p.size * fade, p.size * fade * stretch, p.size * fade);
        dummy.rotation.set(
          Math.sin(theta) * 0.32,
          theta,
          -Math.cos(theta) * 0.38 - p.burstVel * 0.12,
        );
        dummy.updateMatrix();
        splashMesh.current.setMatrixAt(i, dummy.matrix);
      }
      splashMesh.current.instanceMatrix.needsUpdate = true;
    }

    // Whisper-soft optical water ripples
    ringPhase.current = (ringPhase.current + dt * (0.3 + smoothSplash.current * 1.3)) % 1;
    const p1 = ringPhase.current;
    const p2 = (ringPhase.current + 0.5) % 1;

    if (ring1.current && ring1Mat.current) {
      const s1 = 1.05 + p1 * (2.2 + smoothSplash.current * 1.2);
      ring1.current.scale.set(s1, s1, 1);
      ring1Mat.current.uniforms.uOpacity.value = (1 - p1) * (0.025 + smoothSplash.current * 0.07);
    }
    if (ring2.current && ring2Mat.current) {
      const s2 = 1.05 + p2 * (2.2 + smoothSplash.current * 1.2);
      ring2.current.scale.set(s2, s2, 1);
      ring2Mat.current.uniforms.uOpacity.value = (1 - p2) * (0.02 + smoothSplash.current * 0.06);
    }
  });

  return (
    <group ref={group} position={[0.0, 0.16, -0.95]}>
      {/* Main optical clear-glass Rainy teardrop */}
      <mesh geometry={mainGeo}>
        <shaderMaterial
          ref={dropletMat}
          vertexShader={dropletVertex}
          fragmentShader={dropletFragment}
          uniforms={{
            uEnv: { value: fallbackEnv },
            uTime: { value: 0 },
            uSplash: { value: 0 },
          }}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* Razor-thin Fresnel optical edge highlight */}
      <mesh geometry={rimGeo}>
        <shaderMaterial
          ref={rimMat}
          vertexShader={dropletRimVertex}
          fragmentShader={dropletRimFragment}
          uniforms={{
            uTime: { value: 0 },
            uSplash: { value: 0 },
          }}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Delicate translucent crystal-clear glass micro-droplets */}
      <instancedMesh ref={splashMesh} args={[miniDropGeo, undefined, SPLASH_COUNT]}>
        <meshStandardMaterial
          color="#f4faff"
          emissive="#d9eefc"
          emissiveIntensity={0.08}
          roughness={0.04}
          metalness={0.08}
          transparent
          opacity={0.38}
          depthWrite={false}
        />
      </instancedMesh>

      {/* Whisper-soft caustic splash rings */}
      <mesh ref={ring1} position={[0, -0.58, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.0, 0.014, 16, 72]} />
        <shaderMaterial
          ref={ring1Mat}
          vertexShader={dropletRimVertex}
          fragmentShader={ringFragment}
          uniforms={{
            uTime: { value: 0 },
            uSplash: { value: 0 },
            uOpacity: { value: 0.04 },
          }}
          transparent
          depthWrite={false}
        />
      </mesh>
      <mesh ref={ring2} position={[0, -0.58, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.0, 0.012, 16, 72]} />
        <shaderMaterial
          ref={ring2Mat}
          vertexShader={dropletRimVertex}
          fragmentShader={ringFragment}
          uniforms={{
            uTime: { value: 0 },
            uSplash: { value: 0 },
            uOpacity: { value: 0.04 },
          }}
          transparent
          depthWrite={false}
        />
      </mesh>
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
        <ambientLight intensity={1.35} color="#f5faff" />
        <directionalLight position={[4, 7, 5]} intensity={1.85} color="#ffffff" />
        <directionalLight position={[-5, 2, 4]} intensity={0.75} color="#d6ecff" />
        <pointLight position={[0, -3, 3]} intensity={0.4} color="#bae6fd" />
        <StudioEnv />
        <CameraRig />
        <SkyBackdrop />
        <CausticFloor />
        <GiantRainyDroplet />
      </Canvas>
    </div>
  );
}
