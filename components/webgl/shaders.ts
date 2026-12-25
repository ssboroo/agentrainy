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
  vec3 top = vec3(0.955, 0.982, 1.0);
  vec3 mid = vec3(0.878, 0.942, 0.988);
  vec3 bot = vec3(0.79, 0.885, 0.958);
  float t = smoothstep(0.0, 1.0, vUv.y);
  vec3 col = mix(bot, mix(mid, top, smoothstep(0.35, 1.0, t)), t);
  float sheen = sin(vUv.x * 5.0 + uTime * 0.12) * 0.014;
  col += vec3(0.05, 0.14, 0.25) * max(0.0, sheen);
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
  float wave1 = sin(r * 3.8 - uTime * 1.4 - uSplash * 4.0);
  float wave2 = sin(p.x * 2.4 + uTime * 0.5) * cos(p.y * 2.4 - uTime * 0.4);
  float c = smoothstep(0.25, 1.0, 0.5 + 0.35 * wave1 + 0.25 * wave2);
  float mask = smoothstep(2.9, 0.15, r);
  vec3 tint = mix(vec3(0.22, 0.74, 0.97), vec3(0.09, 0.39, 1.0), c * 0.6);
  gl_FragColor = vec4(tint, mask * (0.09 + c * 0.1 + uSplash * 0.06));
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
  float amp = 0.018 + uSplash * 0.048;
  float w1 = sin(p.y * 3.6 - uTime * 2.4 + p.x * 1.6);
  float w2 = cos(p.z * 3.2 + uTime * 1.9 - p.y * 2.2);
  float w3 = sin((p.x + p.z) * 4.5 + uTime * 3.1) * 0.45;
  // Keep the sharp tip smooth
  float tipDamp = smoothstep(2.05, 0.85, p.y);
  return (w1 * 0.5 + w2 * 0.35 + w3 * 0.15) * amp * tipDamp;
}

void main() {
  float d = liquidDisp(position);
  vec3 displaced = position + normal * d;

  // Finite-difference normal perturbation for realistic liquid speculars
  float eps = 0.04;
  float dx = liquidDisp(position + vec3(eps, 0.0, 0.0)) - d;
  float dy = liquidDisp(position + vec3(0.0, eps, 0.0)) - d;
  float dz = liquidDisp(position + vec3(0.0, 0.0, eps)) - d;
  vec3 perturbedNormal = normalize(normal - vec3(dx, dy, dz) * 3.2);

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
  float fresnel = pow(1.0 - ndotv, 2.5);

  vec3 R = reflect(-V, N);
  float ior = 1.333;
  float disp = 0.042 + uSplash * 0.015;
  vec3 Tr = refract(-V, N, 1.0 / (ior - disp));
  vec3 Tg = refract(-V, N, 1.0 / ior);
  vec3 Tb = refract(-V, N, 1.0 / (ior + disp));
  if (dot(Tg, Tg) < 0.001) Tg = R;
  if (dot(Tr, Tr) < 0.001) Tr = Tg;
  if (dot(Tb, Tb) < 0.001) Tb = Tg;

  vec3 refr = vec3(sampleEnv(Tr).r, sampleEnv(Tg).g, sampleEnv(Tb).b);
  vec3 refl = sampleEnv(R);

  // Rich Rainy Studio sapphire-to-cyan liquid absorption gradient
  float hNorm = clamp((vLocalPos.y + 1.65) / 3.7, 0.0, 1.0);
  vec3 deepRainy = vec3(0.06, 0.34, 0.96);   // #0F57F5
  vec3 brightCyan = vec3(0.22, 0.75, 0.98);  // #38BDF8
  vec3 iceCore = vec3(0.84, 0.95, 1.0);      // glacier crystal

  vec3 liquidTint = mix(deepRainy, brightCyan, smoothstep(0.08, 0.72, hNorm));
  liquidTint = mix(liquidTint, iceCore, smoothstep(0.65, 1.0, hNorm) * 0.55);

  // Depth absorption stronger near the thick center, crystal bright near edges
  float thickness = pow(ndotv, 1.25);
  vec3 bodyColor = mix(refr * vec3(0.82, 0.93, 1.0), refr * liquidTint * 1.18, 0.42 + thickness * 0.48);

  // Internal liquid caustics shimmer
  float caustic = sin(vLocalPos.y * 5.2 - uTime * 2.1 + vLocalPos.x * 3.4)
                * cos(vLocalPos.z * 4.6 + uTime * 1.7 - vLocalPos.y * 2.8);
  caustic = smoothstep(0.15, 0.95, 0.5 + 0.5 * caustic);
  bodyColor += brightCyan * caustic * (0.16 + uSplash * 0.14) * (1.0 - fresnel * 0.4);

  // Blend refraction & crisp environment reflection via Fresnel
  vec3 color = mix(bodyColor, refl * vec3(0.95, 0.98, 1.0), clamp(fresnel * 0.85 + 0.1, 0.0, 1.0));

  // Dual crisp studio specular highlights
  vec3 L1 = normalize(vec3(0.48, 0.82, 0.52));
  vec3 L2 = normalize(vec3(-0.65, 0.35, 0.68));
  float spec1 = pow(max(dot(reflect(-L1, N), V), 0.0), 140.0);
  float spec2 = pow(max(dot(reflect(-L2, N), V), 0.0), 42.0);
  color += vec3(1.0) * spec1 * 1.35 + vec3(0.75, 0.93, 1.0) * spec2 * 0.42;

  // Luminous Rainy blue-white rim glow so the giant drop reads unmistakably
  color += mix(brightCyan, vec3(0.94, 0.98, 1.0), 0.55) * fresnel * 0.58;

  gl_FragColor = vec4(color, 0.96);
}
`;

export const dropletRimVertex = /* glsl */ `
uniform float uTime;
uniform float uSplash;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  float wave = sin(position.y * 3.6 - uTime * 2.4) * (0.014 + uSplash * 0.032) * smoothstep(2.05, 0.85, position.y);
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
  float fresnel = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 2.4);
  vec3 ice = vec3(0.92, 0.98, 1.0);
  vec3 cyan = vec3(0.22, 0.74, 0.97);
  vec3 blue = vec3(0.09, 0.39, 1.0);
  float chroma = 0.5 + 0.5 * sin(uTime * 0.7 + fresnel * 8.0);
  vec3 color = mix(ice, mix(cyan, blue, chroma), fresnel);
  gl_FragColor = vec4(color, fresnel * (0.68 + uSplash * 0.22));
}
`;

export const ringFragment = /* glsl */ `
uniform float uOpacity;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  float rim = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 1.6);
  vec3 col = mix(vec3(0.22, 0.74, 0.97), vec3(0.92, 0.98, 1.0), rim);
  gl_FragColor = vec4(col, uOpacity * (0.45 + rim * 0.55));
}
`;
