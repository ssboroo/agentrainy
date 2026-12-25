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
  { t: 0, pos: new THREE.Vector3(-0.15, 0.18, 7.15), look: new THREE.Vector3(0.65, 0.08, 0) },
  { t: 0.28, pos: new THREE.Vector3(0.85, 0.24, 7.25), look: new THREE.Vector3(0.05, 0.04, 0) },
  { t: 0.56, pos: new THREE.Vector3(-0.95, 0.3, 7.3), look: new THREE.Vector3(-0.1, 0.06, 0) },
  { t: 0.82, pos: new THREE.Vector3(0.0, 0.55, 7.1), look: new THREE.Vector3(0, 0.08, 0) },
  { t: 1, pos: new THREE.Vector3(0.1, 0.65, 7.4), look: new THREE.Vector3(0, 0.1, 0) },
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
  const faces = [
    ["#f6fbff", "#d4e8f8", "#1764ff"],
    ["#edf6fe", "#c5e0f6", "#38bdf8"],
    ["#ffffff", "#e2f1fc", "#bae6fd"],
    ["#cde2f2", "#e8f3fb", "#93c5fd"],
    ["#f8fcff", "#d2e8f8", "#0565ff"],
    ["#e6f2fc", "#bfdcf5", "#38bdf8"],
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
      grad.addColorStop(1, "#e2eef8");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Crisp studio softbox reflections
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.beginPath();
      ctx.ellipse(size * 0.3, size * 0.24, size * 0.24, size * 0.12, -0.3, 0, Math.PI * 2);
      ctx.fill();

      const glow = ctx.createRadialGradient(
        size * 0.72,
        size * 0.65,
        2,
        size * 0.72,
        size * 0.65,
        size * 0.44,
      );
      glow.addColorStop(0, accent);
      glow.addColorStop(1, "rgba(23,100,255,0)");
      ctx.globalAlpha = 0.55;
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

/**
 * Builds a classic, iconic sculptural Rainy water drop profile:
 * lush rounded belly at the bottom smoothly tapering with an inflection
 * curve up to a luminous teardrop apex at the top.
 */
function createTeardropGeometry(scale = 1, radialSegments = 96, heightSegments = 80): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= heightSegments; i += 1) {
    const t = i / heightSegments; // 0 = bottom pole, 1 = sharp tip
    const y = THREE.MathUtils.lerp(-1.65, 2.05, t) * scale;
    // Classic teardrop curve: sin(pi*t) weighted toward the bottom belly with smooth concave neck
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
  const currentLook = useRef(new THREE.Vector3(0.65, 0.05, 0));

  useFrame(({ camera }) => {
    const { pos, look } = lerpCamera(sceneState.scroll);
    targetPos.current.set(
      pos.x + sceneState.pointerX * 0.24,
      pos.y - sceneState.pointerY * 0.16,
      pos.z,
    );
    targetLook.current.set(
      look.x + sceneState.pointerX * 0.12,
      look.y - sceneState.pointerY * 0.08,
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
    <mesh position={[0.4, -2.55, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[14, 14]} />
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

const SPLASH_COUNT = 160;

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
  const rimGeo = useMemo(() => createTeardropGeometry(1.022, 64, 48), []);
  const miniDropGeo = useMemo(() => createTeardropGeometry(0.048, 16, 12), []);

  const particlesRef = useRef<SplashParticle[] | null>(null);
  if (particlesRef.current === null) {
    const list: SplashParticle[] = [];
    for (let i = 0; i < SPLASH_COUNT; i += 1) {
      const isAmbient = i < 42;
      list.push({
        angle: seeded(i, 1) * Math.PI * 2,
        elev: (seeded(i, 2) - 0.52) * 2.1,
        baseRadius: isAmbient ? 1.85 + seeded(i, 3) * 1.45 : 1.18 + seeded(i, 3) * 0.45,
        orbitSpeed: (0.28 + seeded(i, 4) * 0.65) * (seeded(i, 5) > 0.5 ? 1 : -1),
        burstSpeed: 1.8 + seeded(i, 6) * 3.8,
        size: isAmbient ? 0.45 + seeded(i, 7) * 0.72 : 0.35 + seeded(i, 7) * 0.85,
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

    // Decay scroll velocity & splash energy smoothly
    sceneState.splashEnergy = Math.max(0, sceneState.splashEnergy - dt * 1.25);
    sceneState.velocity *= Math.pow(0.06, dt);

    // Smoothly track splash energy & scroll-driven spin
    const targetSplash = sceneState.reducedMotion ? 0 : sceneState.splashEnergy;
    smoothSplash.current = THREE.MathUtils.lerp(smoothSplash.current, targetSplash, 0.14);

    const scrollAngle = sceneState.scroll * Math.PI * 4.5 + sceneState.spinTarget;
    smoothSpin.current = THREE.MathUtils.lerp(smoothSpin.current, scrollAngle, 0.085);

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
      // Position the massive Rainy droplet prominently on the right in Hero,
      // then gracefully glide across the stage as the user scrolls
      const focusX =
        sceneState.focus === "hero"
          ? 1.55
          : sceneState.focus === "dive"
            ? -1.45
            : sceneState.focus === "lens"
              ? 1.45
              : 0.0;
      const focusScale =
        sceneState.focus === "hero"
          ? 1.24
          : sceneState.focus === "download" || sceneState.focus === "price"
            ? 1.1
            : 1.05;

      const breathing = 1 + Math.sin(t * 1.1) * 0.018 + smoothSplash.current * 0.04;
      const nextScale = THREE.MathUtils.lerp(group.current.scale.x, focusScale * breathing, 0.07);
      group.current.scale.setScalar(nextScale);

      group.current.position.x = THREE.MathUtils.lerp(group.current.position.x, focusX, 0.055);
      group.current.position.y = Math.sin(t * 0.85) * 0.12 - smoothSplash.current * 0.06;
      group.current.position.z = THREE.MathUtils.lerp(
        group.current.position.z,
        sceneState.focus === "hero" ? 0.35 : -0.35,
        0.05,
      );

      // Dynamic 360°+ scroll spin + velocity banking tilt
      group.current.rotation.y = t * 0.32 + smoothSpin.current + sceneState.pointerX * 0.25;
      const bankTilt = THREE.MathUtils.clamp(sceneState.velocity * 0.018, -0.36, 0.36);
      group.current.rotation.z = THREE.MathUtils.lerp(
        group.current.rotation.z,
        bankTilt + Math.sin(t * 0.55) * 0.045,
        0.08,
      );
      group.current.rotation.x = THREE.MathUtils.lerp(
        group.current.rotation.x,
        Math.abs(bankTilt) * 0.45 + sceneState.pointerY * 0.12,
        0.08,
      );
    }

    // Update 160 glossy 3D water splash droplets
    if (splashMesh.current && particlesRef.current && dummyRef.current) {
      const particles = particlesRef.current;
      const dummy = dummyRef.current;
      const splash = smoothSplash.current;
      const spinDir = sceneState.velocity >= 0 ? 1 : -1;

      for (let i = 0; i < SPLASH_COUNT; i += 1) {
        const p = particles[i];

        // Trigger radial outward water burst when scroll velocity spikes
        if (splash > 0.08 && p.burstDist < 0.35 && p.burstVel < 0.6) {
          const trigger = seeded(i, Math.floor(t * 3) + 11);
          if (p.isAmbient || trigger < Math.min(0.95, splash * 0.85)) {
            p.burstVel = p.burstSpeed * (0.45 + splash * 0.85);
            p.yVel = (p.elev * 0.9 + 0.55) * (0.5 + splash * 0.7);
          }
        }

        // Physics step: outward fling + drag + gravity + gentle return orbit
        p.burstDist += p.burstVel * dt;
        p.burstVel *= Math.pow(0.14, dt);
        p.yOffset += p.yVel * dt;
        p.yVel -= 2.4 * dt; // gravity arc

        // Gently pull droplets back toward the giant droplet when splash calms
        p.burstDist = THREE.MathUtils.lerp(p.burstDist, 0, dt * (p.isAmbient ? 1.2 : 1.9));
        p.yOffset = THREE.MathUtils.lerp(p.yOffset, 0, dt * 1.8);
        if (p.burstDist < 0.05) p.yVel *= 0.6;

        // Tangential spin fling as the giant drop rotates
        p.angle += (p.orbitSpeed * 0.35 + splash * 2.2 * spinDir) * dt;

        const r = p.baseRadius + p.burstDist;
        const x = Math.cos(p.angle) * r;
        const z = Math.sin(p.angle) * r;
        const y = p.elev * 0.95 + Math.sin(t * 1.4 + p.phase) * 0.16 + p.yOffset;

        dummy.position.set(x, y, z);

        // Point each mini teardrop outward along its splash trajectory
        dummy.rotation.set(
          Math.sin(p.angle) * 0.8,
          -p.angle,
          -Math.PI / 2 + p.elev * 0.35,
        );

        // Ambient droplets stay softly visible; burst droplets bloom brightly on scroll
        const vis = p.isAmbient
          ? 0.78 + splash * 0.55
          : Math.min(1.45, (p.burstDist * 0.9 + splash * 0.7));
        const stretch = 1 + Math.min(0.95, p.burstVel * 0.22);
        const s = Math.max(0.001, p.size * vis);
        dummy.scale.set(s, s * stretch, s);
        dummy.updateMatrix();
        splashMesh.current.setMatrixAt(i, dummy.matrix);
      }
      splashMesh.current.instanceMatrix.needsUpdate = true;
    }

    // Expanding liquid splash rings around the giant droplet on scroll
    ringPhase.current = (ringPhase.current + dt * (0.45 + smoothSplash.current * 1.8)) % 1;
    const p1 = ringPhase.current;
    const p2 = (ringPhase.current + 0.5) % 1;
    if (ring1.current && ring1Mat.current) {
      const s1 = 1.2 + p1 * (1.8 + smoothSplash.current * 1.5);
      ring1.current.scale.set(s1, s1, 1);
      ring1Mat.current.uniforms.uOpacity.value = (1 - p1) * Math.min(0.75, 0.08 + smoothSplash.current * 0.65);
    }
    if (ring2.current && ring2Mat.current) {
      const s2 = 1.2 + p2 * (1.8 + smoothSplash.current * 1.5);
      ring2.current.scale.set(s2, s2, 1);
      ring2Mat.current.uniforms.uOpacity.value = (1 - p2) * Math.min(0.75, 0.08 + smoothSplash.current * 0.65);
    }
  });

  return (
    <group ref={group} position={[1.55, 0.04, 0.35]}>
      {/* Massive sculptural 3D Rainy Water Drop */}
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

      {/* Luminous Fresnel crystal rim shell */}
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

      {/* 160 glossy 3D micro water droplets that splash outward on scroll */}
      <instancedMesh ref={splashMesh} args={[miniDropGeo, undefined, SPLASH_COUNT]}>
        <meshStandardMaterial
          color="#5ecbff"
          emissive="#1764ff"
          emissiveIntensity={0.38}
          roughness={0.08}
          metalness={0.18}
          transparent
          opacity={0.82}
        />
      </instancedMesh>

      {/* Two subtle liquid splash rings */}
      <mesh ref={ring1} position={[0, -0.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.0, 0.022, 16, 72]} />
        <shaderMaterial
          ref={ring1Mat}
          vertexShader={dropletRimVertex}
          fragmentShader={ringFragment}
          uniforms={{
            uTime: { value: 0 },
            uSplash: { value: 0 },
            uOpacity: { value: 0.1 },
          }}
          transparent
          depthWrite={false}
        />
      </mesh>
      <mesh ref={ring2} position={[0, -0.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.0, 0.018, 16, 72]} />
        <shaderMaterial
          ref={ring2Mat}
          vertexShader={dropletRimVertex}
          fragmentShader={ringFragment}
          uniforms={{
            uTime: { value: 0 },
            uSplash: { value: 0 },
            uOpacity: { value: 0.1 },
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
        camera={{ position: [-0.15, 0.18, 7.15], fov: 38, near: 0.1, far: 60 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <ambientLight intensity={1.3} color="#eaf5ff" />
        <directionalLight position={[4, 7, 5]} intensity={2.2} color="#ffffff" />
        <directionalLight position={[-5, 2, 4]} intensity={1.1} color="#38bdf8" />
        <pointLight position={[0, -3, 3]} intensity={0.9} color="#1764ff" />
        <StudioEnv />
        <CameraRig />
        <SkyBackdrop />
        <CausticFloor />
        <GiantRainyDroplet />
      </Canvas>
    </div>
  );
}
