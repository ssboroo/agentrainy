"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, MeshTransmissionMaterial } from "@react-three/drei";
import * as THREE from "three";
import { sceneState } from "@/lib/scene-state";
import { skyFragment, skyVertex } from "./shaders";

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

function createTeardropGeometry(scale = 1, radialSegments = 96, heightSegments = 80) {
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

function LiquidGlass({
  tint = "#eef6ff",
  thickness = 1.2,
  attenuation = "#3B82F6",
}: {
  tint?: string;
  thickness?: number;
  attenuation?: string;
}) {
  return (
    <MeshTransmissionMaterial
      backside
      samples={sceneState.mobile ? 5 : 8}
      resolution={sceneState.mobile ? 256 : 512}
      transmission={1}
      thickness={thickness}
      roughness={0.045}
      ior={1.38}
      chromaticAberration={0.018}
      anisotropy={0.08}
      distortion={0.04}
      distortionScale={0.18}
      temporalDistortion={0.02}
      color={tint}
      attenuationColor={attenuation}
      attenuationDistance={1.85}
      clearcoat={1}
      clearcoatRoughness={0.04}
      envMapIntensity={1.35}
      depthWrite
    />
  );
}

function waterBeadMaterial() {
  return (
    <meshPhysicalMaterial
      color="#7eb6ff"
      roughness={0.035}
      metalness={0}
      transmission={0.78}
      thickness={0.42}
      ior={1.333}
      clearcoat={1}
      clearcoatRoughness={0.03}
      attenuationColor="#2563EB"
      attenuationDistance={0.55}
      envMapIntensity={1.55}
      specularIntensity={1}
      transparent
      depthWrite={false}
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

function StudioEnvironment() {
  return (
    <Environment resolution={256} environmentIntensity={1.15}>
      <Lightformer intensity={4.2} rotation-x={Math.PI / 2} position={[0, 6, -8]} scale={[12, 12, 1]} color="#ffffff" />
      <Lightformer intensity={2.1} rotation-y={Math.PI / 2} position={[-6, 1.2, -1]} scale={[18, 1.1, 1]} color="#dbeafe" />
      <Lightformer intensity={2.6} rotation-y={-Math.PI / 2} position={[8, 1.4, 0]} scale={[18, 1.4, 1]} color="#ffffff" />
      <Lightformer intensity={1.2} position={[0, -4, 4]} scale={[10, 4, 1]} color="#93c5fd" />
      <Lightformer form="ring" intensity={1.45} scale={7} position={[1.5, 2.2, 5]} color="#ffffff" />
    </Environment>
  );
}

function SceneLights() {
  return (
    <>
      <ambientLight intensity={0.48} />
      <directionalLight position={[4.4, 6.6, 3.4]} intensity={1.85} color="#ffffff" />
      <directionalLight position={[-4.8, 2.1, 2.6]} intensity={0.82} color="#bfdbfe" />
      <spotLight position={[2.2, 5.4, 4.2]} intensity={16} angle={0.42} penumbra={0.75} color="#ffffff" />
      <pointLight position={[1.6, 2.4, 4.8]} intensity={8} distance={14} color="#ffffff" />
    </>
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

const RAIN_COUNT_DESKTOP = 56;
const RAIN_COUNT_MOBILE = 22;
const ORBIT_COUNT_DESKTOP = 64;
const ORBIT_COUNT_MOBILE = 28;

function AmbientRain({ count }: { count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const drops = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const side = seeded(i, 4) > 0.5 ? 1 : -1;
      const inward = seeded(i, 5) > 0.72;
      return {
        x: side * THREE.MathUtils.lerp(inward ? 1.6 : 3.1, 8.6, seeded(i, 1)),
        y: THREE.MathUtils.lerp(-6.4, 6.4, seeded(i, 2)),
        z: THREE.MathUtils.lerp(-4.6, 1.1, seeded(i, 3)),
        scale: THREE.MathUtils.lerp(0.028, 0.058, seeded(i, 6)),
        speed: THREE.MathUtils.lerp(1.05, 2.55, seeded(i, 7)),
        phase: seeded(i, 8) * Math.PI * 2,
      };
    });
  }, [count]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const flow = useRef(0);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const motion = sceneState.reducedMotion ? 0.18 : 1;
    flow.current += dt * motion * (1 + Math.min(1.1, Math.abs(sceneState.velocity) * 0.04));
    if (!mesh.current) return;
    const t = sceneState.reducedMotion ? 0 : clock.elapsedTime;
    for (let i = 0; i < count; i += 1) {
      const drop = drops[i];
      let y = drop.y - flow.current * drop.speed;
      while (y < -6.4) y += 12.8;
      dummy.position.set(drop.x + Math.sin(t * 0.45 + drop.phase) * 0.04, y, drop.z);
      dummy.rotation.set(0.12, drop.phase, 0.06);
      dummy.scale.set(drop.scale, drop.scale * 1.48, drop.scale);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 24, 18]} />
      {waterBeadMaterial()}
    </instancedMesh>
  );
}

function OrbitDroplets({ count }: { count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const field = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const ring = 1.22 + (i % 4) * 0.08;
      const angle = (i / count) * Math.PI * 2 + seeded(i, 9) * 0.28;
      return {
        rainX: (seeded(i, 11) * 2 - 1) * 8.4,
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
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 22, 16]} />
      {waterBeadMaterial()}
    </instancedMesh>
  );
}

function GlassEmblems() {
  const studio = useRef<THREE.Group>(null);
  const dive = useRef<THREE.Group>(null);
  const lens = useRef<THREE.Group>(null);
  const dropGeo = useMemo(() => createTeardropGeometry(0.92, 128, 96), []);
  const diveDrop = useMemo(() => createTeardropGeometry(0.52, 96, 72), []);
  const diveRing = useMemo(() => new THREE.TorusGeometry(0.98, 0.155, 48, 160), []);
  const diveWave = useMemo(() => new THREE.CapsuleGeometry(0.042, 0.2, 10, 20), []);
  const lensOuter = useMemo(() => new THREE.TorusGeometry(0.9, 0.145, 48, 160), []);
  const lensInner = useMemo(() => new THREE.TorusGeometry(0.54, 0.1, 40, 128), []);
  const lensCrescent = useMemo(() => new THREE.TorusGeometry(0.9, 0.145, 32, 64, Math.PI * 0.5), []);
  const lensBead = useMemo(() => new THREE.SphereGeometry(0.12, 40, 28), []);

  useLayoutEffect(() => {
    return () => {
      dropGeo.dispose();
      diveDrop.dispose();
      diveRing.dispose();
      diveWave.dispose();
      lensOuter.dispose();
      lensInner.dispose();
      lensCrescent.dispose();
      lensBead.dispose();
    };
  }, [dropGeo, diveDrop, diveRing, diveWave, lensOuter, lensInner, lensCrescent, lensBead]);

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
        <mesh geometry={diveRing}>
          <LiquidGlass tint="#eef6ff" thickness={0.95} attenuation="#1D4ED8" />
        </mesh>
        <mesh geometry={diveDrop} position={[0, -0.04, 0.12]}>
          <LiquidGlass tint="#f5f9ff" thickness={0.82} attenuation="#3B82F6" />
        </mesh>
        <mesh geometry={diveWave} position={[-0.14, -0.18, 0.28]} rotation={[0, 0, 0.55]}>
          <LiquidGlass tint="#dbeafe" thickness={0.28} attenuation="#1D4ED8" />
        </mesh>
        <mesh geometry={diveWave} position={[0.02, -0.12, 0.28]} rotation={[0, 0, 0.42]} scale={[1, 1.35, 1]}>
          <LiquidGlass tint="#dbeafe" thickness={0.28} attenuation="#1D4ED8" />
        </mesh>
        <mesh geometry={diveWave} position={[0.18, -0.16, 0.28]} rotation={[0, 0, 0.5]}>
          <LiquidGlass tint="#dbeafe" thickness={0.28} attenuation="#1D4ED8" />
        </mesh>
      </group>
      <group ref={lens}>
        <mesh geometry={lensOuter}>
          <LiquidGlass tint="#eef6ff" thickness={0.92} attenuation="#2563EB" />
        </mesh>
        <mesh geometry={lensInner}>
          <LiquidGlass tint="#f5f9ff" thickness={0.7} attenuation="#3B82F6" />
        </mesh>
        <mesh geometry={lensCrescent} rotation={[0, 0, -0.7]}>
          <LiquidGlass tint="#dbeafe" thickness={0.78} attenuation="#1D4ED8" />
        </mesh>
        <mesh geometry={lensBead} position={[0.14, 0.18, 0.16]}>
          <meshPhysicalMaterial
            color="#f8fbff"
            roughness={0.035}
            metalness={0}
            transmission={0.88}
            thickness={0.28}
            ior={1.4}
            clearcoat={1}
            clearcoatRoughness={0.03}
            attenuationColor="#93C5FD"
            attenuationDistance={0.7}
            envMapIntensity={1.4}
            transparent
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}

export function RainWorld() {
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    const update = () => {
      const isMobile = window.innerWidth < 768;
      sceneState.mobile = isMobile;
      setMobile(isMobile);
    };
    const onPointer = (event: PointerEvent) => {
      sceneState.pointerX = (event.clientX / window.innerWidth) * 2 - 1;
      sceneState.pointerY = (event.clientY / window.innerHeight) * 2 - 1;
    };
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    sceneState.reducedMotion = media.matches;
    update();
    window.addEventListener("resize", update);
    window.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  const rainCount = mobile ? RAIN_COUNT_MOBILE : RAIN_COUNT_DESKTOP;
  const orbitCount = mobile ? ORBIT_COUNT_MOBILE : ORBIT_COUNT_DESKTOP;

  return (
    <div className="webgl-stage" data-webgl="active" aria-hidden="true">
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0.04, 0.06, 7.7], fov: 38, near: 0.1, far: 60 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onCreated={({ gl }) => {
          gl.setClearColor("#F4F7FB", 1);
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.08;
          gl.outputColorSpace = THREE.SRGBColorSpace;
          const canvas = gl.domElement;
          const onLost = (event: Event) => {
            event.preventDefault();
            sceneState.webglReady = false;
          };
          canvas.addEventListener("webglcontextlost", onLost, false);
        }}
      >
        <StudioReady />
        <CameraRig />
        <StudioEnvironment />
        <SceneLights />
        <SkyBackdrop />
        <AmbientRain count={rainCount} />
        <OrbitDroplets count={orbitCount} />
        <GlassEmblems />
      </Canvas>
    </div>
  );
}
