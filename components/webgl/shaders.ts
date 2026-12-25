export const skyVertex = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const skyFragment = /* glsl */ `
varying vec3 vWorld;
uniform float uTime;
void main() {
  float h = clamp(vWorld.y * 0.07 + 0.5, 0.0, 1.0);
  vec3 zenith = vec3(0.93, 0.97, 1.0);
  vec3 mid = vec3(0.72, 0.86, 0.95);
  vec3 horizon = vec3(0.55, 0.74, 0.88);
  vec3 color = mix(horizon, mid, smoothstep(0.0, 0.48, h));
  color = mix(color, zenith, smoothstep(0.42, 1.0, h));
  float shaft = pow(max(0.0, sin(vWorld.x * 0.11 + uTime * 0.08)), 8.0);
  color += shaft * vec3(0.18, 0.22, 0.24);
  float haze = 0.04 * sin(vWorld.x * 0.21 + vWorld.z * 0.13 + uTime * 0.15);
  gl_FragColor = vec4(color + haze, 1.0);
}
`;

export const causticVertex = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const causticFragment = /* glsl */ `
varying vec2 vUv;
varying vec3 vWorld;
uniform float uTime;
void main() {
  vec2 uv = vUv * 9.0;
  float c = 0.0;
  c += sin(uv.x * 2.2 + uTime * 0.65) * sin(uv.y * 1.9 - uTime * 0.48);
  c += sin((uv.x + uv.y) * 3.1 - uTime * 0.82);
  c += sin(length(uv - 4.5) * 3.6 - uTime * 1.1);
  float glow = smoothstep(-0.1, 1.45, c);
  vec3 deep = vec3(0.42, 0.64, 0.82);
  vec3 ice = vec3(0.96, 0.99, 1.0);
  vec3 color = mix(deep, ice, glow);
  float fade = smoothstep(11.0, 2.2, length(vWorld.xz));
  gl_FragColor = vec4(color, (0.28 + glow * 0.5) * fade);
}
`;

export const ribbonVertex = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vNormal = normalize(mat3(modelMatrix) * normal);
  vView = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const ribbonFragment = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  vec3 deep = vec3(0.090, 0.392, 1.0);
  vec3 mid = vec3(0.145, 0.588, 1.0);
  vec3 cyan = vec3(0.220, 0.741, 0.973);
  vec3 color = mix(deep, mid, smoothstep(0.0, 0.55, vUv.x));
  color = mix(color, cyan, smoothstep(0.42, 1.0, vUv.x));
  float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 1.8);
  float edge = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
  float core = 1.0 - abs(vUv.y - 0.5) * 1.4;
  color += fresnel * 0.22 + core * 0.08;
  float alpha = 0.55 + edge * 0.28 + fresnel * 0.18;
  gl_FragColor = vec4(color, clamp(alpha, 0.42, 0.94));
}
`;

export const glassVertex = /* glsl */ `
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying vec3 vView;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vView = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const glassFragment = /* glsl */ `
uniform samplerCube uEnv;
uniform float uIor;
uniform float uDispersion;
uniform float uTime;
uniform float uOpacity;
uniform vec3 uTint;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying vec3 vView;

vec3 sampleEnv(vec3 dir) {
  return textureCube(uEnv, normalize(dir)).rgb;
}

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(vView);
  float ndotv = max(dot(N, V), 0.0);
  float fresnel = pow(1.0 - ndotv, 2.6);

  vec3 R = reflect(-V, N);
  float ior = max(1.05, uIor);
  vec3 Tr = refract(-V, N, 1.0 / (ior - uDispersion));
  vec3 Tg = refract(-V, N, 1.0 / ior);
  vec3 Tb = refract(-V, N, 1.0 / (ior + uDispersion));
  if (dot(Tg, Tg) < 0.001) Tg = R;
  if (dot(Tr, Tr) < 0.001) Tr = Tg;
  if (dot(Tb, Tb) < 0.001) Tb = Tg;

  vec3 refr = vec3(sampleEnv(Tr).r, sampleEnv(Tg).g, sampleEnv(Tb).b);
  vec3 refl = sampleEnv(R);
  vec3 color = mix(refr * uTint, refl, clamp(fresnel * 0.92 + 0.08, 0.0, 1.0));

  vec3 L = normalize(vec3(0.42, 0.86, 0.38));
  float spec = pow(max(dot(reflect(-L, N), V), 0.0), 96.0);
  float spec2 = pow(max(dot(reflect(-normalize(vec3(-0.6, 0.2, 0.7)), N), V), 0.0), 48.0);
  color += spec * 1.05 + spec2 * 0.28;
  color += fresnel * vec3(0.62, 0.84, 1.0) * 0.42;

  float pulse = 0.5 + 0.5 * sin(uTime * 0.7 + vWorldPos.y * 2.4);
  color += pulse * fresnel * 0.04;

  gl_FragColor = vec4(color, uOpacity);
}
`;

export const glassRimVertex = /* glsl */ `
varying vec3 vNormal;
varying vec3 vView;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vNormal = normalize(mat3(modelMatrix) * normal);
  vView = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const glassRimFragment = /* glsl */ `
varying vec3 vNormal;
varying vec3 vView;
uniform float uTime;
void main() {
  float fresnel = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 2.2);
  vec3 ice = vec3(0.86, 0.95, 1.0);
  vec3 cyan = vec3(0.22, 0.74, 0.97);
  vec3 blue = vec3(0.09, 0.39, 1.0);
  float chroma = 0.5 + 0.5 * sin(uTime * 0.55 + fresnel * 10.0);
  vec3 color = mix(ice, mix(cyan, blue, chroma), fresnel);
  gl_FragColor = vec4(color, fresnel * 0.78);
}
`;
