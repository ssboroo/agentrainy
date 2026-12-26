import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { sceneState } from "@/lib/scene-state";

// Bend two subdivided sheets in camera space. Their outer edges stay anchored
// to the viewport even as the camera follows the product demos.
const vertex = `
  uniform float time;
  uniform float layer;
  uniform vec2 cursor;
  varying vec2 st;
  varying vec3 viewPoint;
  varying vec3 surfaceNormal;
  vec3 surface(vec2 point) {
    float x = (point.x - .5) * 2.14;
    float v = point.y - .5;
    float phase = time * .52 + layer * 3.2;
    float sweep = sin(5.2*x + phase);
    float bend = cos(7.*x - phase*.8 + cursor.x*.6);
    float height = -.91 + (.83 - .38*layer)*x*x
                 + .14*sweep + .09*bend + cursor.y*.085;
    float width = .31 + .17*sin(6.*x + phase + .6);
    float depth = 9. + layer + v*bend + .24*cos(v*4. + x*5. + phase);
    vec2 screen = vec2(x, height + width*v);
    return vec3(screen * depth / vec2(projectionMatrix[0][0], projectionMatrix[1][1]), -depth);
  }
  void main() {
    st = uv;
    viewPoint = surface(uv);
    vec2 stepUV = vec2(.001, 0.);
    vec3 tangent = surface(uv + stepUV) - surface(uv - stepUV);
    vec3 across = surface(uv + stepUV.yx) - surface(uv - stepUV.yx);
    surfaceNormal = normalize(cross(tangent, across));
    gl_Position = projectionMatrix * vec4(viewPoint, 1.);
  }
`;

const fragment = `
  uniform float strength;
  varying vec2 st;
  varying vec3 viewPoint;
  varying vec3 surfaceNormal;
  void main() {
    vec3 n = normalize(surfaceNormal);
    vec3 ray = reflect(normalize(viewPoint), n);
    float edge = min(st.y, 1.-st.y);
    float rim = 1. - smoothstep(.0, max(.016, fwidth(edge)*1.5), edge);
    float fresnel = pow(max(0., 1.-abs(dot(n, normalize(viewPoint)))), 3.);
    float strip = exp(-24.*abs(ray.y + .34*ray.x - .14));
    float seam = exp(-65.*abs(edge-.055));
    vec3 color = mix(vec3(.24,.56,.93), vec3(.93,.98,1.), .5+.5*ray.y);
    color += vec3(.22,.15,.24)*seam + vec3(.75)*(strip+rim);
    float alpha = (.24+.36*fresnel+.65*rim+.48*strip+.3*seam);
    gl_FragColor = vec4(color, min(1.,alpha)*strength);
  }
`;

function Sheet({ layer }: { layer: number }) {
  const material = useRef<THREE.ShaderMaterial>(null);
  const initial = useMemo(() => ({
    layer: { value: layer },
    time: { value: 0 },
    cursor: { value: new THREE.Vector2() },
    strength: { value: 1 },
  }), [layer]);

  useFrame((_, dt) => {
    if (!material.current) return;
    const uniforms = material.current.uniforms;
    if (!sceneState.reducedMotion) {
      uniforms.time.value += Math.min(dt, .05);
      const p = uniforms.cursor.value;
      p.x = THREE.MathUtils.damp(p.x, sceneState.pointerX, 4, dt);
      p.y = THREE.MathUtils.damp(p.y, sceneState.pointerY, 4, dt);
    }
    uniforms.strength.value = (.35 + .65 * sceneState.morphStudio) * (sceneState.mobile ? .62 : 1);
  });

  return (
    <mesh frustumCulled={false} renderOrder={-2 - layer}>
      <planeGeometry args={[1, 1, 144, 18]} />
      <shaderMaterial ref={material} transparent depthWrite={false} uniforms={initial}
        vertexShader={vertex} fragmentShader={fragment} />
    </mesh>
  );
}

export function GlassWaves() {
  return <><Sheet layer={1} /><Sheet layer={0} /></>;
}
