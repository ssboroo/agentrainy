"use client";

import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { sceneState } from "@/lib/scene-state";
import {
  causticFragment,
  causticVertex,
  glassFragment,
  glassRimFragment,
  glassRimVertex,
  glassVertex,
  ribbonFragment,
  ribbonVertex,
  skyFragment,
  skyVertex,
} from "./shaders";

const CAMERA_KEYS = [
  { t: 0, pos: new THREE.Vector3(0.18, 0.12, 6.2), look: new THREE.Vector3(0.55, 0.02, 0) },
  { t: 0.28, pos: new THREE.Vector3(1.35, 0.28, 6.55), look: new THREE.Vector3(0.15, 0.02, 0) },
  { t: 0.56, pos: new THREE.Vector3(-1.45, 0.34, 6.6), look: new THREE.Vector3(-0.2, 0.08, 0) },
  { t: 0.84, pos: new THREE.Vector3(0.08, 1.05, 8.55), look: new THREE.Vector3(0, 0.16, 0) },
  { t: 1, pos: new THREE.Vector3(0.12, 1.18, 8.95), look: new THREE.Vector3(0, 0.2, 0) },
];

const BAR_HEIGHTS = [10, 16, 24, 34, 20, 40, 48, 30, 52, 36, 46, 28, 38, 22, 32, 18, 12];
const BAR_COLORS = BAR_HEIGHTS.map((_, i) => {
  const dist = Math.abs(i - (BAR_HEIGHTS.length - 1) / 2) / ((BAR_HEIGHTS.length - 1) / 2);
  if (dist < 0.35) return new THREE.Color("#1764FF");
  if (dist < 0.7) return new THREE.Color("#2596FF");
  return new THREE.Color("#38BDF8");
});

const envState: { cube: THREE.CubeTexture | null } = { cube: null };

function lerpCamera(progress: number) {
  const p = THREE.MathUtils.clamp(progress, 0, 1);
  let i = 0;
  while (i < CAMERA_KEYS.length - 2 && p > CAMERA_KEYS[i + 1].t) i += 1;
  const a = CAMERA_KEYS[i];
  const b = CAMERA_KEYS[i + 1];
  const span = Math.max(0.0001, b.t - a.t);
  const k = THREE.MathUtils.smoothstep((p - a.t) / span, 0, 1);
  return {
    pos: a.pos.clone().lerp(b.pos, k),
    look: a.look.clone().lerp(b.look, k),
  };
}

function shaderUniforms(mesh: THREE.Mesh | null) {
  const material = mesh?.material;
  if (!material || Array.isArray(material) || !("uniforms" in material)) return null;
  return (material as THREE.ShaderMaterial).uniforms;
}

function makeFallbackCube() {
  const canvas = document.createElement("canvas");
  canvas.width = 4;
  canvas.height = 4;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#d6e8f4";
    ctx.fillRect(0, 0, 4, 4);
  }
  const cube = new THREE.CubeTexture([canvas, canvas, canvas, canvas, canvas, canvas]);
  cube.needsUpdate = true;
  return cube;
}

function GlacierEnvironment() {
  const ready = useRef(false);

  useFrame(({ gl, scene }) => {
    if (ready.current) return;
    ready.current = true;

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color("#d7ebf7");

    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(18, 24, 24),
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        uniforms: { uTime: { value: 0.4 } },
        side: THREE.BackSide,
        depthWrite: false,
      }),
    );
    envScene.add(sky);

    const addOrb = (color: string, position: [number, number, number], radius: number) => {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 24, 24),
        new THREE.MeshBasicMaterial({ color }),
      );
      mesh.position.set(...position);
      envScene.add(mesh);
    };

    addOrb("#ffffff", [5.4, 6.8, 3.2], 2.8);
    addOrb("#7dd3fc", [-6.4, 1.6, -2.2], 2.6);
    addOrb("#1764ff", [2.8, -4.6, 3.6], 1.8);
    addOrb("#f8fbff", [-1.4, 3.8, -5.8], 2.2);
    addOrb("#38bdf8", [4.2, -1.2, -4.4], 1.4);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      new THREE.MeshBasicMaterial({ color: "#eef6fb" }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -4.2;
    envScene.add(floor);

    const cubeRT = new THREE.WebGLCubeRenderTarget(256, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    const cubeCam = new THREE.CubeCamera(0.1, 40, cubeRT);
    cubeCam.update(gl, envScene);
    envState.cube = cubeRT.texture;

    const pmrem = new THREE.PMREMGenerator(gl);
    const rt = pmrem.fromScene(envScene, 0.04);
    scene.environment = rt.texture;
    scene.environmentIntensity = 1.15;
  });

  return null;
}

function SkyDome() {
  const mesh = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const uniforms = shaderUniforms(mesh.current);
    if (uniforms) uniforms.uTime.value = sceneState.reducedMotion ? 0 : clock.elapsedTime;
  });

  return (
    <mesh ref={mesh} scale={28}>
      <sphereGeometry args={[1, 32, 32]} />
      <shaderMaterial
        vertexShader={skyVertex}
        fragmentShader={skyFragment}
        uniforms={{ uTime: { value: 0 } }}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}

function CausticFloor() {
  const mesh = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const uniforms = shaderUniforms(mesh.current);
    if (uniforms) uniforms.uTime.value = sceneState.reducedMotion ? 0.4 : clock.elapsedTime;
  });

  return (
    <mesh ref={mesh} rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.92, 0]}>
      <planeGeometry args={[24, 24, 1, 1]} />
      <shaderMaterial
        vertexShader={causticVertex}
        fragmentShader={causticFragment}
        uniforms={{ uTime: { value: 0 } }}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

function GlassMesh({
  geometry,
  ior,
  dispersion,
  opacity = 0.94,
  tint = "#f4fbff",
  scale = 1,
  rotation,
  position,
}: {
  geometry: ReactNode;
  ior: number;
  dispersion: number;
  opacity?: number;
  tint?: string;
  scale?: number | [number, number, number];
  rotation?: [number, number, number];
  position?: [number, number, number];
}) {
  const mesh = useRef<THREE.Mesh>(null);
  const fallback = useMemo(() => makeFallbackCube(), []);
  const tintColor = useMemo(() => new THREE.Color(tint), [tint]);

  useFrame(({ clock }) => {
    const uniforms = shaderUniforms(mesh.current);
    if (!uniforms) return;
    uniforms.uTime.value = sceneState.reducedMotion ? 0 : clock.elapsedTime;
    if (envState.cube) uniforms.uEnv.value = envState.cube;
  });

  return (
    <mesh ref={mesh} scale={scale} rotation={rotation} position={position}>
      {geometry}
      <shaderMaterial
        vertexShader={glassVertex}
        fragmentShader={glassFragment}
        uniforms={{
          uEnv: { value: fallback },
          uIor: { value: ior },
          uDispersion: { value: dispersion },
          uTime: { value: 0 },
          uOpacity: { value: opacity },
          uTint: { value: tintColor },
        }}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

function GlassSculpture() {
  const group = useRef<THREE.Group>(null);
  const rim = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = sceneState.reducedMotion ? 0 : clock.elapsedTime;
    const uniforms = shaderUniforms(rim.current);
    if (uniforms) uniforms.uTime.value = t;
    if (!group.current) return;
    const dive = sceneState.focus === "dive" ? 0.82 : 1;
    const lens = sceneState.focus === "lens" ? 0.78 : 1;
    const scale = THREE.MathUtils.lerp(group.current.scale.x, Math.min(dive, lens), 0.06);
    group.current.scale.setScalar(scale);
    group.current.rotation.y = t * 0.1 + sceneState.pointerX * 0.2;
    group.current.rotation.x = Math.sin(t * 0.22) * 0.05 + sceneState.pointerY * 0.08;
    group.current.position.y = Math.sin(t * 0.5) * 0.07;
    const hero = sceneState.focus === "hero";
    group.current.position.x = THREE.MathUtils.lerp(group.current.position.x, hero ? 0.92 : 0.08, 0.05);
    group.current.position.z = THREE.MathUtils.lerp(group.current.position.z, hero ? 0.15 : 0, 0.05);
  });

  return (
    <group ref={group} position={[0.92, 0.02, 0.15]}>
      <GlassMesh
        geometry={<sphereGeometry args={[1.38, 80, 80]} />}
        ior={1.48}
        dispersion={0.045}
        opacity={0.96}
        tint="#f7fcff"
      />
      <mesh ref={rim} scale={1.03}>
        <sphereGeometry args={[1.38, 48, 48]} />
        <shaderMaterial
          vertexShader={glassRimVertex}
          fragmentShader={glassRimFragment}
          uniforms={{ uTime: { value: 0 } }}
          transparent
          depthWrite={false}
        />
      </mesh>
      <GlassMesh
        geometry={<sphereGeometry args={[0.42, 40, 40]} />}
        ior={1.33}
        dispersion={0.02}
        opacity={0.88}
        tint="#e8f6ff"
      />
      <GlassMesh
        geometry={<torusGeometry args={[1.78, 0.034, 18, 140]} />}
        ior={1.52}
        dispersion={0.05}
        opacity={0.9}
        rotation={[Math.PI / 2.35, 0.28, 0.18]}
      />
    </group>
  );
}

function SoundRibbon() {
  const mesh = useRef<THREE.Mesh>(null);
  const segs = 120;
  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array((segs + 1) * 2 * 3);
    const uvs = new Float32Array((segs + 1) * 2 * 2);
    const indices: number[] = [];
    for (let i = 0; i <= segs; i += 1) {
      const u = i / segs;
      uvs[i * 4] = u;
      uvs[i * 4 + 1] = 0;
      uvs[i * 4 + 2] = u;
      uvs[i * 4 + 3] = 1;
      if (i < segs) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  }, []);

  useFrame(({ clock }) => {
    const t = sceneState.reducedMotion ? 0.2 : clock.elapsedTime;
    const dive = sceneState.focus === "dive";
    const amp = dive ? 1.34 : 0.78;
    const positions = geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i <= segs; i += 1) {
      const u = i / segs;
      const x = (u - 0.5) * 5.4;
      const wave =
        Math.sin(x * 2.05 + t * 2.1) * 0.26 * amp +
        Math.sin(x * 5.2 - t * 2.7) * 0.1 * amp +
        Math.sin(x * 9.4 + t * 1.35) * 0.045 * amp;
      const z = Math.cos(x * 1.45 + t * 1.2) * 0.34 * amp;
      const half = 0.055 + Math.abs(wave) * 0.035;
      positions.setXYZ(i * 2, x, wave + half, z);
      positions.setXYZ(i * 2 + 1, x, wave - half, z + 0.05);
    }
    positions.needsUpdate = true;
    geometry.computeVertexNormals();
    if (!mesh.current) return;
    mesh.current.position.x = THREE.MathUtils.lerp(mesh.current.position.x, dive ? 0.02 : -0.42, 0.05);
    mesh.current.position.y = THREE.MathUtils.lerp(mesh.current.position.y, dive ? -0.28 : -0.98, 0.05);
    mesh.current.position.z = THREE.MathUtils.lerp(mesh.current.position.z, dive ? 1.35 : 0.42, 0.05);
    mesh.current.rotation.z = Math.sin(t * 0.32) * 0.05;
    mesh.current.scale.setScalar(THREE.MathUtils.lerp(mesh.current.scale.x, dive ? 1.18 : 0.98, 0.05));
  });

  return (
    <mesh ref={mesh} geometry={geometry} position={[-0.42, -0.98, 0.42]} rotation={[0.22, 0.32, -0.05]}>
      <shaderMaterial
        vertexShader={ribbonVertex}
        fragmentShader={ribbonFragment}
        uniforms={{}}
        transparent
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}

function SoundBars() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useLayoutEffect(() => {
    if (!mesh.current) return;
    BAR_COLORS.forEach((color, i) => mesh.current!.setColorAt(i, color));
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, []);

  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const t = sceneState.reducedMotion ? 0.3 : clock.elapsedTime;
    const dive = sceneState.focus === "dive";
    const amp = dive ? 1.28 : 0.74;
    BAR_HEIGHTS.forEach((base, i) => {
      const live = (base / 52) * (0.58 + 0.42 * Math.sin(t * 2.35 + i * 0.48)) * amp;
      dummy.position.set((i - 8) * 0.09, live * 0.18 - 0.02, 0);
      dummy.scale.set(0.028, Math.max(0.08, live * 0.38), 0.028);
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.position.x = THREE.MathUtils.lerp(mesh.current.position.x, dive ? 0.04 : -0.58, 0.05);
    mesh.current.position.y = THREE.MathUtils.lerp(mesh.current.position.y, dive ? -1.02 : -1.22, 0.05);
    mesh.current.position.z = THREE.MathUtils.lerp(mesh.current.position.z, dive ? 1.62 : 0.9, 0.05);
    mesh.current.rotation.y = 0.24 + sceneState.pointerX * 0.1;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, BAR_HEIGHTS.length]} position={[-0.58, -1.22, 0.9]}>
      <capsuleGeometry args={[1, 0.42, 6, 12]} />
      <meshPhysicalMaterial
        color="#ffffff"
        roughness={0.12}
        metalness={0.04}
        transmission={0.55}
        thickness={0.4}
        clearcoat={1}
        transparent
        opacity={0.9}
      />
    </instancedMesh>
  );
}

function OpticalPrism() {
  const group = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = sceneState.reducedMotion ? 0 : clock.elapsedTime;
    const lens = sceneState.focus === "lens";
    if (!group.current) return;
    group.current.position.x = THREE.MathUtils.lerp(group.current.position.x, lens ? 0.12 : 2.22, 0.05);
    group.current.position.y = THREE.MathUtils.lerp(group.current.position.y, lens ? 0.22 : 0.18, 0.05);
    group.current.position.z = THREE.MathUtils.lerp(group.current.position.z, lens ? 1.28 : 0.08, 0.05);
    group.current.rotation.y = t * 0.2 + sceneState.pointerX * 0.22;
    group.current.rotation.x = 0.38 + Math.sin(t * 0.38) * 0.05;
    group.current.scale.setScalar(THREE.MathUtils.lerp(group.current.scale.x, lens ? 1.28 : 1.02, 0.05));
  });

  return (
    <group ref={group} position={[2.22, 0.18, 0.08]}>
      <GlassMesh
        geometry={<cylinderGeometry args={[0.62, 0.62, 1.12, 3]} />}
        ior={1.64}
        dispersion={0.07}
        opacity={0.95}
        rotation={[0.15, 0.4, 0.08]}
      />
      <GlassMesh
        geometry={<cylinderGeometry args={[0.74, 0.74, 0.14, 56]} />}
        ior={1.52}
        dispersion={0.04}
        opacity={0.92}
      />
      <GlassMesh
        geometry={<torusGeometry args={[0.98, 0.038, 16, 100]} />}
        ior={1.5}
        dispersion={0.055}
        opacity={0.9}
        rotation={[Math.PI / 2, 0, 0]}
      />
    </group>
  );
}

function RainDroplets() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const helper = useRef(new THREE.Object3D());
  const seeds = useMemo(
    () =>
      Array.from({ length: 48 }, (_, i) => ({
        x: ((i * 47) % 100) / 10 - 5,
        y: ((i * 29) % 80) / 10 - 2.4,
        z: ((i * 17) % 70) / 10 - 3.5,
        s: 0.028 + ((i * 13) % 10) / 220,
        speed: 0.16 + ((i * 7) % 9) / 30,
      })),
    [],
  );

  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const t = sceneState.reducedMotion ? 0 : clock.elapsedTime;
    const dummy = helper.current;
    seeds.forEach((seed, i) => {
      const y = ((seed.y - t * seed.speed + 8) % 6.4) - 3.1;
      dummy.position.set(
        seed.x + Math.sin(t * 0.4 + i) * 0.08 + sceneState.pointerX * 0.12,
        y,
        seed.z,
      );
      dummy.scale.set(seed.s * 5.4, seed.s * 8.6, seed.s * 5.4);
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, seeds.length]}>
      <sphereGeometry args={[0.12, 14, 14]} />
      <meshPhysicalMaterial
        color="#f7fcff"
        transmission={0.96}
        thickness={0.28}
        roughness={0.04}
        ior={1.33}
        transparent
        opacity={0.85}
      />
    </instancedMesh>
  );
}

function LightShafts() {
  const group = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = sceneState.reducedMotion ? 0 : clock.elapsedTime;
    group.current.rotation.z = Math.sin(t * 0.08) * 0.04;
  });

  return (
    <group ref={group} position={[0.4, 1.6, -2.4]}>
      {[ -1.4, -0.4, 0.7, 1.6 ].map((x, i) => (
        <mesh key={x} position={[x, 0, 0]} rotation={[0.2, 0.1 * i, -0.35]}>
          <planeGeometry args={[0.18 + i * 0.04, 7.2]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.08} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

function SceneRig() {
  const look = useRef(new THREE.Vector3());

  useFrame(({ camera }) => {
    const target = lerpCamera(sceneState.scroll);
    target.pos.x += sceneState.pointerX * 0.26;
    target.pos.y += -sceneState.pointerY * 0.14;
    camera.position.lerp(target.pos, 0.045);
    look.current.lerp(target.look, 0.05);
    camera.lookAt(look.current);
  });

  return null;
}

function Scene() {
  return (
    <>
      <GlacierEnvironment />
      <SkyDome />
      <ambientLight intensity={0.62} />
      <directionalLight position={[4.5, 6.2, 3.4]} intensity={1.5} color="#ffffff" />
      <directionalLight position={[-5.2, 1.4, -2.2]} intensity={0.7} color="#7dd3fc" />
      <LightShafts />
      <CausticFloor />
      <GlassSculpture />
      <SoundRibbon />
      <SoundBars />
      <OpticalPrism />
      <RainDroplets />
      <SceneRig />
    </>
  );
}

export function RainWorld() {
  return (
    <div className="webgl-stage" data-webgl="ready" aria-hidden="true">
      <Canvas
        dpr={[1, 2]}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
          failIfMajorPerformanceCaveat: false,
        }}
        camera={{ position: [0.12, 0.38, 7.35], fov: 38, near: 0.1, far: 60 }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
          gl.toneMapping = THREE.NeutralToneMapping;
          gl.toneMappingExposure = 1.04;
          sceneState.webglReady = true;
        }}
      >
        <Scene />
      </Canvas>
    </div>
  );
}
