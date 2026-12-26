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
    float height = -.98 + (1.26 - .52*layer)*x*x
                 + .14*sweep + .09*bend + cursor.y*.085;
    float width = .42 + .21*sin(6.*x + phase + .6);
    float depth = 9. + layer + v*bend + .41*cos(v*4. + x*5. + phase) + .075*sin(v*10. - x*8. + phase);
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
    // Studio reflections, refracted light bands and a spectral rim.
    float light = ray.y + .34*ray.x;
    float strip = exp(-21.*abs(light-.14)) + .85*exp(-38.*abs(light+.55));
    float seam = exp(-70.*abs(edge-.048));
    float sky = .5+.5*sin(5.*light+ray.z*2.);
    vec3 color = mix(vec3(.04,.32,.84), vec3(.95,.99,1.), sky);
    vec3 spectrum = .5+.5*cos(22.*light + vec3(0.,2.,4.));
    color += spectrum * (.22*fresnel+.5*seam);
    color += vec3(.9)*(strip+rim) + vec3(.4,.56,.65)*seam;
    float alpha = (.46+.44*fresnel+.7*rim+.55*strip+.36*seam);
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

// Only shade the upper quarter of the viewport for the moving water light.
function WaterLight() {
  const material = useRef<THREE.ShaderMaterial>(null);
  const initial = useMemo(() => ({ phase: { value: 0 }, intensity: { value: 1 } }), []);
  useFrame((_, dt) => {
    if (!material.current) return;
    const u = material.current.uniforms;
    if (!sceneState.reducedMotion) u.phase.value += Math.min(dt, .05) * .36;
    u.intensity.value = sceneState.morphStudio;
  });
  return (
    <mesh frustumCulled={false} renderOrder={-4}>
      <planeGeometry />
      <shaderMaterial ref={material} uniforms={initial} transparent depthWrite={false}
        vertexShader={`
          varying vec2 st;
          void main() {
            st = uv;
            gl_Position = vec4(uv.x*2.-1., .5+.5*uv.y, .99, 1.);
          }
        `}
        fragmentShader={`
          uniform float phase;
          uniform float intensity;
          varying vec2 st;
          void main() {
            float d = 1.-st.y;
            vec2 p = vec2((st.x-.5)*48./(1.+d), d*12.);
            p += .85*sin(p.yx*1.2+phase) + .4*cos(p*2.-phase);
            float wave = sin(p.x+phase)+cos(p.y-phase)+.3*sin(p.x*2.+p.y);
            float line = exp(-5.*abs(wave));
            float beam = pow(.5+.5*cos(p.x+phase), 4.);
            float glow = (.24+.72*line)*exp(-5.*d)+.18*beam*st.y;
            gl_FragColor = vec4(1.,1.,1.,glow*intensity);
          }
        `} />
    </mesh>
  );
}

export function GlassWaves() {
  return <><WaterLight /><Sheet layer={1} /><Sheet layer={0} /></>;
}
