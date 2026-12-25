export const skyVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const skyFragment = /* glsl */ `
varying vec2 vUv;
uniform float uTime;
void main() {
  vec3 top = vec3(0.972, 0.988, 1.0);
  vec3 mid = vec3(0.922, 0.962, 0.992);
  vec3 bot = vec3(0.865, 0.925, 0.972);
  float t = smoothstep(0.0, 1.0, vUv.y);
  vec3 col = mix(bot, mix(mid, top, smoothstep(0.35, 1.0, t)), t);
  float sheen = sin(vUv.x * 4.2 + uTime * 0.1) * 0.01;
  col += vec3(0.04, 0.09, 0.16) * max(0.0, sheen);
  gl_FragColor = vec4(col, 1.0);
}
`;

export const causticVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const causticFragment = /* glsl */ `
varying vec2 vUv;
uniform float uTime;
uniform float uSplash;
void main() {
  vec2 p = (vUv - 0.5) * 6.0;
  float r = length(p);
  float wave1 = sin(r * 3.8 - uTime * 1.2 - uSplash * 3.2);
  float wave2 = sin(p.x * 2.2 + uTime * 0.45) * cos(p.y * 2.2 - uTime * 0.35);
  float c = smoothstep(0.3, 1.0, 0.5 + 0.35 * wave1 + 0.25 * wave2);
  float mask = smoothstep(2.9, 0.2, r);
  vec3 tint = mix(vec3(0.76, 0.91, 0.99), vec3(1.0, 1.0, 1.0), c * 0.72);
  gl_FragColor = vec4(tint, mask * (0.04 + c * 0.045 + uSplash * 0.03));
}
`;

export const dropletVertex = /* glsl */ `
uniform float uTime;
uniform float uSplash;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying vec3 vView;
varying vec3 vLocalPos;

float liquidDisp(vec3 p) {
  float amp = 0.012 + uSplash * 0.036;
  float w1 = sin(p.y * 3.4 - uTime * 2.0 + p.x * 1.4);
  float w2 = cos(p.z * 3.0 + uTime * 1.6 - p.y * 2.0);
  float w3 = sin((p.x + p.z) * 4.2 + uTime * 2.5) * 0.4;
  float tipDamp = smoothstep(2.05, 0.85, p.y);
  return (w1 * 0.5 + w2 * 0.35 + w3 * 0.15) * amp * tipDamp;
}

void main() {
  float d = liquidDisp(position);
  vec3 displaced = position + normal * d;

  float eps = 0.04;
  float dx = liquidDisp(position + vec3(eps, 0.0, 0.0)) - d;
  float dy = liquidDisp(position + vec3(0.0, eps, 0.0)) - d;
  float dz = liquidDisp(position + vec3(0.0, 0.0, eps)) - d;
  vec3 perturbedNormal = normalize(normal - vec3(dx, dy, dz) * 2.6);

  vec4 world = modelMatrix * vec4(displaced, 1.0);
  vWorldPos = world.xyz;
  vLocalPos = position;
  vWorldNormal = normalize(mat3(modelMatrix) * perturbedNormal);
  vView = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const dropletFragment = /* glsl */ `
uniform samplerCube uEnv;
uniform float uTime;
uniform float uSplash;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying vec3 vView;
varying vec3 vLocalPos;

vec3 sampleEnv(vec3 dir) {
  return textureCube(uEnv, normalize(dir)).rgb;
}

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(vView);
  float ndotv = clamp(dot(N, V), 0.0, 1.0);

  // Crisp architectural glass Fresnel (razor-thin silhouette edge, clear interior)
  float fresnel = pow(1.0 - ndotv, 3.8);
  float rimSoft = pow(1.0 - ndotv, 2.2);

  vec3 R = reflect(-V, N);
  float ior = 1.333;
  float disp = 0.036 + uSplash * 0.014;
  vec3 Tr = refract(-V, N, 1.0 / (ior - disp));
  vec3 Tg = refract(-V, N, 1.0 / ior);
  vec3 Tb = refract(-V, N, 1.0 / (ior + disp));
  if (dot(Tg, Tg) < 0.001) Tg = R;
  if (dot(Tr, Tr) < 0.001) Tr = Tg;
  if (dot(Tb, Tb) < 0.001) Tb = Tg;

  // Optical chromatic dispersion in refracted studio environment
  vec3 refr = vec3(sampleEnv(Tr).r, sampleEnv(Tg).g, sampleEnv(Tb).b);
  vec3 refl = sampleEnv(R);

  // Ultra-clear icy alabaster / pale-sky interior tint (never opaque cartoon blue)
  float hNorm = clamp((vLocalPos.y + 1.65) / 3.7, 0.0, 1.0);
  vec3 paleSky = vec3(0.86, 0.94, 0.99);
  vec3 pureIce = vec3(0.96, 0.99, 1.0);
  vec3 clearTint = mix(paleSky, pureIce, smoothstep(0.15, 0.9, hNorm));

  // Subtle internal caustic shimmer
  float caustic = sin(vLocalPos.y * 4.8 - uTime * 1.6 + vLocalPos.x * 3.0)
                * cos(vLocalPos.z * 4.2 + uTime * 1.3 - vLocalPos.y * 2.4);
  caustic = smoothstep(0.3, 0.98, 0.5 + 0.5 * caustic);

  vec3 interior = refr * clearTint + vec3(0.9, 0.97, 1.0) * caustic * (0.06 + uSplash * 0.05);

  // Delicate prismatic iridescent glass dispersion strictly along the grazing rim
  float prismPhase = vWorldNormal.x * 4.2 + vWorldNormal.y * 3.6 + uTime * 0.35;
  vec3 prism = vec3(
    0.88 + 0.12 * sin(prismPhase),
    0.94 + 0.06 * sin(prismPhase + 2.1),
    0.98 + 0.02 * sin(prismPhase + 4.2)
  );
  vec3 edgeColor = mix(vec3(0.74, 0.9, 0.99), prism, 0.65);

  vec3 color = mix(interior, refl * vec3(0.98, 0.995, 1.0), clamp(fresnel * 0.9 + 0.08, 0.0, 1.0));
  color = mix(color, edgeColor, fresnel * 0.55);

  // Sharp, small optical studio specular pinpoints (Leica / Apple glass glints)
  vec3 L1 = normalize(vec3(0.45, 0.84, 0.55));
  vec3 L2 = normalize(vec3(-0.62, 0.42, 0.66));
  float spec1 = pow(max(dot(reflect(-L1, N), V), 0.0), 190.0);
  float spec2 = pow(max(dot(reflect(-L2, N), V), 0.0), 110.0);
  color += vec3(1.0) * (spec1 * 1.45 + spec2 * 0.65);

  // Crisp silhouette line with mostly transparent center (0.08 -> 0.72 at rim)
  float alpha = clamp(0.08 + rimSoft * 0.12 + fresnel * 0.58 + (spec1 + spec2) * 0.82, 0.07, 0.86);
  gl_FragColor = vec4(color, alpha);
}
`;

export const dropletRimVertex = /* glsl */ `
uniform float uTime;
uniform float uSplash;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  float wave = sin(position.y * 3.4 - uTime * 2.0) * (0.01 + uSplash * 0.024) * smoothstep(2.05, 0.85, position.y);
  vec4 world = modelMatrix * vec4(position + normal * wave, 1.0);
  vNormal = normalize(mat3(modelMatrix) * normal);
  vView = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const dropletRimFragment = /* glsl */ `
varying vec3 vNormal;
varying vec3 vView;
uniform float uTime;
uniform float uSplash;
void main() {
  float fresnel = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 4.4);
  vec3 whiteGlass = vec3(0.98, 0.995, 1.0);
  vec3 iceCyan = vec3(0.72, 0.91, 0.99);
  vec3 subtleBlue = vec3(0.56, 0.78, 0.98);
  float chroma = 0.5 + 0.5 * sin(uTime * 0.5 + fresnel * 9.0);
  vec3 color = mix(whiteGlass, mix(iceCyan, subtleBlue, chroma), fresnel * 0.75);
  gl_FragColor = vec4(color, fresnel * (0.34 + uSplash * 0.12));
}
`;

export const ringFragment = /* glsl */ `
uniform float uOpacity;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  float rim = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 2.2);
  vec3 col = mix(vec3(0.78, 0.92, 0.99), vec3(1.0, 1.0, 1.0), rim);
  gl_FragColor = vec4(col, uOpacity * (0.28 + rim * 0.42));
}
`;
