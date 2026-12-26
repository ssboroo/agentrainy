"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { buildRainField, DIVE_SVG, LENS_SVG, sampleLogoTargets, STUDIO_SVG } from "@/lib/logo-targets";
import { sceneState } from "@/lib/scene-state";
import {
  causticFragment,
  causticVertex,
  emblemFragment,
  emblemVertex,
  morphFragment,
  morphVertex,
  rainStreakFragment,
  rainStreakVertex,
  skyFragment,
  skyVertex,
} from "./shaders";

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

function createTeardropGeometry(scale = 1, radialSegments = 64, heightSegments = 48) {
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

function shapesFromSvg(svg: string) {
  const loader = new SVGLoader();
  const data = loader.parse(svg);
  return data.paths.flatMap((path) => path.toShapes());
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

function CausticFloor() {
  const mat = useRef<THREE.ShaderMaterial>(null);
  useFrame(({ clock }) => {
    if (!mat.current) return;
    mat.current.uniforms.uTime.value = sceneState.reducedMotion ? 0 : clock.elapsedTime;
    mat.current.uniforms.uSplash.value = sceneState.splashEnergy;
    mat.current.uniforms.uMorph.value =
      sceneState.morphStudio + sceneState.morphDive + sceneState.morphLens;
  });

  return (
    <mesh position={[0, -2.7, -0.4]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[16, 16]} />
      <shaderMaterial
        ref={mat}
        vertexShader={causticVertex}
        fragmentShader={causticFragment}
        uniforms={{
          uTime: { value: 0 },
          uSplash: { value: 0 },
          uMorph: { value: 0 },
        }}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

const STREAK_COUNT_DESKTOP = 180;
const STREAK_COUNT_MOBILE = 90;

function FineRain({ count }: { count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const streaks = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const z = THREE.MathUtils.lerp(-5, 1.4, Math.pow(seeded(i, 3), 1.2));
      const depth = THREE.MathUtils.clamp((z + 5) / 6.4, 0, 1);
      return {
        x: (seeded(i, 1) * 2 - 1) * 9.2,
        y: THREE.MathUtils.lerp(-6.2, 6.2, seeded(i, 2)),
        z,
        depth,
        length: THREE.MathUtils.lerp(0.28, 0.95, depth),
        width: THREE.MathUtils.lerp(0.01, 0.022, depth),
        speed: THREE.MathUtils.lerp(1.0, 3.1, depth),
        phase: seeded(i, 8) * Math.PI * 2,
      };
    });
  }, [count]);

  const geo = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(1, 1);
    const opacity = new Float32Array(count);
    const tint = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      opacity[i] = THREE.MathUtils.lerp(0.16, 0.34, streaks[i].depth);
      tint[i] = seeded(i, 10);
    }
    geometry.setAttribute("aOpacity", new THREE.InstancedBufferAttribute(opacity, 1));
    geometry.setAttribute("aTint", new THREE.InstancedBufferAttribute(tint, 1));
    return geometry;
  }, [count, streaks]);

  useLayoutEffect(() => () => geo.dispose(), [geo]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const flow = useRef(0);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const motion = sceneState.reducedMotion ? 0.2 : 1;
    flow.current += dt * motion * (1 + Math.min(1.2, Math.abs(sceneState.velocity) * 0.04));
    const formed =
      (sceneState.morphStudio + sceneState.morphDive + sceneState.morphLens) *
      (1 - sceneState.morphRain);
    const fade = 1 - formed * 0.55;
    if (!mesh.current) return;
    const t = sceneState.reducedMotion ? 0 : clock.elapsedTime;
    for (let i = 0; i < count; i += 1) {
      const s = streaks[i];
      let y = s.y - flow.current * s.speed;
      while (y < -6.2) y += 12.4;
      dummy.position.set(s.x + Math.sin(t * 0.5 + s.phase) * 0.04, y, s.z);
      dummy.rotation.set(0, 0, 0.12);
      dummy.scale.set(s.width, s.length, 1);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    const material = mesh.current.material as THREE.ShaderMaterial;
    if (material.uniforms?.uFade) material.uniforms.uFade.value = fade;
  });

  return (
    <instancedMesh ref={mesh} args={[geo, undefined, count]} frustumCulled={false}>
      <shaderMaterial
        vertexShader={rainStreakVertex}
        fragmentShader={rainStreakFragment}
        uniforms={{ uFade: { value: 1 } }}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </instancedMesh>
  );
}

function logoOffset() {
  const mobile = sceneState.mobile;
  if (sceneState.focus === "dive") return { x: mobile ? -0.78 : -2.82, y: mobile ? 1.58 : 1.48 };
  if (sceneState.focus === "lens") return { x: mobile ? 0.78 : 2.42, y: mobile ? 1.58 : 1.38 };
  return { x: mobile ? 0.78 : 2.48, y: mobile ? 2.08 : 1.02 };
}

function MorphCloud({ count }: { count: number }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const field = useMemo(() => buildRainField(count), [count]);

  const geo = useMemo(() => {
    const sphere = new THREE.SphereGeometry(1, 10, 8);
    const geometry = new THREE.InstancedBufferGeometry();
    if (sphere.index) geometry.setIndex(sphere.index.clone());
    geometry.setAttribute("position", sphere.getAttribute("position").clone());
    geometry.setAttribute("normal", sphere.getAttribute("normal").clone());
    geometry.instanceCount = count;

    const meta = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      meta[i * 3] = field.seed[i];
      meta[i * 3 + 1] = field.speed[i];
      meta[i * 3 + 2] = field.scale[i];
    }

    geometry.setAttribute("aRain", new THREE.InstancedBufferAttribute(field.rain, 3));
    geometry.setAttribute("aStudio", new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute("aDive", new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute("aLens", new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute("aMeta", new THREE.InstancedBufferAttribute(meta, 3));
    geometry.setAttribute("aTint", new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3));
    sphere.dispose();
    return geometry;
  }, [count, field]);

  useLayoutEffect(() => () => geo.dispose(), [geo]);

  useEffect(() => {
    let alive = true;
    Promise.all([
      sampleLogoTargets("studio", count),
      sampleLogoTargets("dive", count),
      sampleLogoTargets("lens", count),
    ]).then(([studio, dive, lens]) => {
      if (!alive) return;
      const studioAttr = geo.getAttribute("aStudio") as THREE.InstancedBufferAttribute;
      const diveAttr = geo.getAttribute("aDive") as THREE.InstancedBufferAttribute;
      const lensAttr = geo.getAttribute("aLens") as THREE.InstancedBufferAttribute;
      const tintAttr = geo.getAttribute("aTint") as THREE.InstancedBufferAttribute;
      studioAttr.copyArray(studio.positions);
      diveAttr.copyArray(dive.positions);
      lensAttr.copyArray(lens.positions);
      const packed = tintAttr.array as Float32Array;
      for (let i = 0; i < count; i += 1) {
        packed[i * 3] = studio.tint[i];
        packed[i * 3 + 1] = dive.tint[i];
        packed[i * 3 + 2] = lens.tint[i];
      }
      studioAttr.needsUpdate = true;
      diveAttr.needsUpdate = true;
      lensAttr.needsUpdate = true;
      tintAttr.needsUpdate = true;
    });
    return () => {
      alive = false;
    };
  }, [count, geo]);

  const smooth = useRef({ studio: 0, dive: 0, lens: 0, rain: 1 });
  const intro = useRef(0);
  const flow = useRef(0);
  const offset = useRef({ x: 2.72, y: 1.08 });

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const morphDt = Math.min(0.12, rawDelta);
    sceneState.splashEnergy = Math.max(0, sceneState.splashEnergy - dt * 1.2);
    sceneState.velocity *= Math.pow(0.06, dt);
    intro.current = Math.min(1, intro.current + morphDt * (sceneState.reducedMotion ? 8 : 1.15));
    flow.current += dt * (sceneState.reducedMotion ? 0.25 : 1) * (1 + sceneState.splashEnergy * 0.45);

    const ease = sceneState.reducedMotion ? 1 : 1 - Math.exp(-morphDt * 5.2);
    smooth.current.studio = THREE.MathUtils.lerp(
      smooth.current.studio,
      sceneState.morphStudio * intro.current,
      ease,
    );
    smooth.current.dive = THREE.MathUtils.lerp(smooth.current.dive, sceneState.morphDive, ease);
    smooth.current.lens = THREE.MathUtils.lerp(smooth.current.lens, sceneState.morphLens, ease);
    smooth.current.rain = THREE.MathUtils.lerp(smooth.current.rain, sceneState.morphRain, ease);

    const nextOffset = logoOffset();
    offset.current.x = THREE.MathUtils.lerp(offset.current.x, nextOffset.x, ease);
    offset.current.y = THREE.MathUtils.lerp(offset.current.y, nextOffset.y, ease);

    if (!mat.current) return;
    const uniforms = mat.current.uniforms;
    uniforms.uTime.value = sceneState.reducedMotion ? 0 : clock.elapsedTime;
    uniforms.uFlow.value = flow.current;
    uniforms.uStudio.value = smooth.current.studio;
    uniforms.uDive.value = smooth.current.dive;
    uniforms.uLens.value = smooth.current.lens;
    uniforms.uRain.value = smooth.current.rain;
    uniforms.uIntro.value = 1;
    uniforms.uPointer.value.set(sceneState.pointerX, sceneState.pointerY);
    uniforms.uOffset.value.set(offset.current.x, offset.current.y, 0.55);
    uniforms.uMobile.value = sceneState.mobile ? 1 : 0;
    uniforms.uLogoScale.value = sceneState.mobile ? 0.5 : 1;
  });

  return (
    <mesh geometry={geo} frustumCulled={false}>
      <shaderMaterial
        ref={mat}
        vertexShader={morphVertex}
        fragmentShader={morphFragment}
        uniforms={{
          uTime: { value: 0 },
          uFlow: { value: 0 },
          uStudio: { value: 0 },
          uDive: { value: 0 },
          uLens: { value: 0 },
          uRain: { value: 1 },
          uIntro: { value: 1 },
          uPointer: { value: new THREE.Vector2() },
          uOffset: { value: new THREE.Vector3(2.72, 1.08, 0.55) },
          uMobile: { value: 0 },
          uLogoScale: { value: 1 },
        }}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

function GlassEmblems() {
  const studio = useRef<THREE.Group>(null);
  const dive = useRef<THREE.Group>(null);
  const lens = useRef<THREE.Group>(null);
  const studioMat = useRef<THREE.ShaderMaterial>(null);
  const diveMat = useRef<THREE.ShaderMaterial>(null);
  const lensMat = useRef<THREE.ShaderMaterial>(null);
  const dropGeo = useMemo(() => createTeardropGeometry(0.62, 64, 48), []);
  const diveDrop = useMemo(() => createTeardropGeometry(0.38, 40, 28), []);
  const lensGeo = useMemo(() => {
    const shapes = shapesFromSvg(LENS_SVG);
    const geometry = new THREE.ShapeGeometry(shapes, 24);
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    if (box) {
      const cx = (box.min.x + box.max.x) * 0.5;
      const cy = (box.min.y + box.max.y) * 0.5;
      geometry.translate(-cx, -cy, 0);
      const size = Math.max(box.max.x - box.min.x, box.max.y - box.min.y) || 1;
      geometry.scale(1.58 / size, 1.58 / size, 1);
    }
    geometry.computeVertexNormals();
    return geometry;
  }, []);
  const studioMark = useMemo(() => {
    const shapes = shapesFromSvg(STUDIO_SVG);
    const geometry = new THREE.ShapeGeometry(shapes, 18);
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    if (box) {
      const cx = (box.min.x + box.max.x) * 0.5;
      const cy = (box.min.y + box.max.y) * 0.5;
      geometry.translate(-cx, -cy, 0);
      const size = Math.max(box.max.x - box.min.x, box.max.y - box.min.y) || 1;
      geometry.scale(1.72 / size, 1.72 / size, 1);
    }
    return geometry;
  }, []);
  const diveMark = useMemo(() => {
    const shapes = shapesFromSvg(DIVE_SVG);
    const geometry = new THREE.ShapeGeometry(shapes, 18);
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    if (box) {
      const cx = (box.min.x + box.max.x) * 0.5;
      const cy = (box.min.y + box.max.y) * 0.5;
      geometry.translate(-cx, -cy, 0);
      const size = Math.max(box.max.x - box.min.x, box.max.y - box.min.y) || 1;
      geometry.scale(1.58 / size, 1.58 / size, 1);
    }
    return geometry;
  }, []);

  useLayoutEffect(() => {
    return () => {
      dropGeo.dispose();
      diveDrop.dispose();
      lensGeo.dispose();
      studioMark.dispose();
      diveMark.dispose();
    };
  }, [dropGeo, diveDrop, lensGeo, studioMark, diveMark]);

  useFrame(({ clock }) => {
    const t = sceneState.reducedMotion ? 0 : clock.elapsedTime;
    const rain = sceneState.morphRain;
    const studioW = sceneState.morphStudio * (1 - rain);
    const diveW = sceneState.morphDive * (1 - rain);
    const lensW = sceneState.morphLens * (1 - rain);
    const offset = logoOffset();

    if (studio.current) {
      studio.current.visible = studioW > 0.04;
      studio.current.rotation.y = t * 0.12 + sceneState.pointerX * 0.16;
      studio.current.position.set(offset.x, offset.y + Math.sin(t * 0.8) * 0.04, 0.55);
      studio.current.scale.setScalar(sceneState.mobile ? 0.5 : 1);
    }
    if (dive.current) {
      dive.current.visible = diveW > 0.04;
      dive.current.rotation.y = t * 0.1 + sceneState.pointerX * 0.14;
      dive.current.position.set(offset.x, offset.y + Math.sin(t * 0.7) * 0.04, 0.55);
      dive.current.scale.setScalar(sceneState.mobile ? 0.5 : 1);
    }
    if (lens.current) {
      lens.current.visible = lensW > 0.04;
      lens.current.rotation.z = t * 0.08;
      lens.current.rotation.y = sceneState.pointerX * 0.16;
      lens.current.position.set(offset.x, offset.y + Math.sin(t * 0.75) * 0.04, 0.55);
      lens.current.scale.setScalar(sceneState.mobile ? 0.5 : 1);
    }
    if (studioMat.current) {
      studioMat.current.uniforms.uTime.value = t;
      studioMat.current.uniforms.uOpacity.value = studioW * 0.72;
      studioMat.current.uniforms.uBreath.value = sceneState.reducedMotion ? 0 : 1;
    }
    if (diveMat.current) {
      diveMat.current.uniforms.uTime.value = t;
      diveMat.current.uniforms.uOpacity.value = diveW * 0.74;
      diveMat.current.uniforms.uBreath.value = sceneState.reducedMotion ? 0 : 1;
    }
    if (lensMat.current) {
      lensMat.current.uniforms.uTime.value = t;
      lensMat.current.uniforms.uOpacity.value = lensW * 0.74;
      lensMat.current.uniforms.uBreath.value = sceneState.reducedMotion ? 0 : 1;
    }
  });

  return (
    <group>
      <group ref={studio}>
        <mesh geometry={studioMark}>
          <shaderMaterial
            ref={studioMat}
            vertexShader={emblemVertex}
            fragmentShader={emblemFragment}
            uniforms={{
              uTime: { value: 0 },
              uOpacity: { value: 0 },
              uBreath: { value: 1 },
              uTint: { value: new THREE.Color("#1D4ED8") },
            }}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh geometry={dropGeo} position={[0, 0, 0.04]} scale={0.92}>
          <shaderMaterial
            vertexShader={emblemVertex}
            fragmentShader={emblemFragment}
            uniforms={{
              uTime: { value: 0 },
              uOpacity: { value: 0.55 },
              uBreath: { value: 1 },
              uTint: { value: new THREE.Color("#2563EB") },
            }}
            transparent
            depthWrite={false}
          />
        </mesh>
      </group>
      <group ref={dive}>
        <mesh geometry={diveMark}>
          <shaderMaterial
            ref={diveMat}
            vertexShader={emblemVertex}
            fragmentShader={emblemFragment}
            uniforms={{
              uTime: { value: 0 },
              uOpacity: { value: 0 },
              uBreath: { value: 1 },
              uTint: { value: new THREE.Color("#1D4ED8") },
            }}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh geometry={diveDrop} position={[0, -0.04, 0.05]}>
          <shaderMaterial
            vertexShader={emblemVertex}
            fragmentShader={emblemFragment}
            uniforms={{
              uTime: { value: 0 },
              uOpacity: { value: 0.22 },
              uBreath: { value: 1 },
              uTint: { value: new THREE.Color("#60A5FA") },
            }}
            transparent
            depthWrite={false}
          />
        </mesh>
      </group>
      <group ref={lens}>
        <mesh geometry={lensGeo}>
          <shaderMaterial
            ref={lensMat}
            vertexShader={emblemVertex}
            fragmentShader={emblemFragment}
            uniforms={{
              uTime: { value: 0 },
              uOpacity: { value: 0 },
              uBreath: { value: 1 },
              uTint: { value: new THREE.Color("#2563EB") },
            }}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  );
}

function SceneLights() {
  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[4.2, 6.4, 3.2]} intensity={1.5} color="#ffffff" />
      <directionalLight position={[-4.5, 1.8, 2.4]} intensity={0.7} color="#93C5FD" />
      <pointLight position={[0, 2.4, 3]} intensity={10} distance={14} color="#60A5FA" />
    </>
  );
}

export function RainWorld() {
  const [mobile, setMobile] = useState(false);
  const [dpr, setDpr] = useState<[number, number]>([1, 1.5]);

  useEffect(() => {
    const update = () => {
      const isMobile = window.innerWidth < 768;
      sceneState.mobile = isMobile;
      setMobile(isMobile);
      setDpr(isMobile ? [1, 1.2] : [1, 1.5]);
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

  const particles = mobile ? 2200 : 4200;
  const streaks = mobile ? STREAK_COUNT_MOBILE : STREAK_COUNT_DESKTOP;

  return (
    <div className="webgl-stage" data-webgl="active" aria-hidden="true">
      <Canvas
        dpr={dpr}
        camera={{ position: [0.04, 0.06, 7.7], fov: 38, near: 0.1, far: 60 }}
        gl={{ antialias: !mobile, alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.setClearColor("#F4F7FB", 1);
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
        <SceneLights />
        <SkyBackdrop />
        <CausticFloor />
        <FineRain count={streaks} />
        <MorphCloud count={particles} />
        <GlassEmblems />
      </Canvas>
    </div>
  );
}
