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
uniform float uScroll;
uniform vec2 uPointer;
uniform float uDive;
uniform float uLens;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

void main() {
  vec2 uv = vUv;
  vec2 p = uv * 2.0 - 1.0;
  p.x *= 1.35;

  vec3 porcelain = vec3(0.957, 0.969, 0.984);
  vec3 wash = vec3(0.910, 0.945, 1.0);
  vec3 mistBlue = vec3(0.863, 0.922, 1.0);
  vec3 silver = vec3(0.55, 0.70, 0.90);
  vec3 cyan = vec3(0.376, 0.647, 0.980);
  vec3 sapphire = vec3(0.114, 0.306, 0.847);

  float horizon = smoothstep(-0.2, 0.9, uv.y);
  vec3 col = mix(wash, porcelain, horizon);
  col = mix(col, mistBlue, 0.16 + uDive * 0.06 + uLens * 0.05);

  vec2 lightUv = uv + uPointer * 0.035;
  float shaft = 0.0;
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    vec2 origin = vec2(0.16 + fi * 0.12, 1.14);
    vec2 dir = normalize(lightUv - origin + vec2(sin(uTime * 0.07 + fi) * 0.04, 0.0));
    float beam = pow(max(0.0, 1.0 - abs(dir.x) * (2.5 + fi * 0.12)), 6.0);
    beam *= smoothstep(0.0, 0.58, lightUv.y) * (0.55 + 0.45 * sin(uTime * 0.16 + fi));
    shaft += beam * (0.05 - fi * 0.004);
  }
  col += mix(silver, cyan, 0.45 + uLens * 0.25) * shaft * 0.42;
  col += sapphire * uDive * 0.025;

  float mist = noise(uv * 3.2 + vec2(uTime * 0.018, uScroll * 0.35));
  mist += noise(uv * 7.4 - vec2(uTime * 0.012, 0.0)) * 0.4;
  col += silver * mist * 0.03;
  col += cyan * mist * 0.02;

  float vignette = smoothstep(1.38, 0.22, length(p));
  col *= 0.95 + vignette * 0.05;
  gl_FragColor = vec4(col, 1.0);
}
`;

export const glassVertex = /* glsl */ `
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vWorld;
uniform float uTime;
uniform float uWobble;

void main() {
  vec3 transformed = position;
  vec3 objectNormal = normal;
  float wave = sin(position.y * 3.1 - uTime * 1.35) * 0.01 * uWobble;
  transformed += normal * wave;

  #ifdef USE_INSTANCING
    transformed = (instanceMatrix * vec4(transformed, 1.0)).xyz;
    objectNormal = mat3(instanceMatrix) * objectNormal;
  #endif

  vec4 world = modelMatrix * vec4(transformed, 1.0);
  vWorld = world.xyz;
  vNormal = normalize(mat3(modelMatrix) * objectNormal);
  vView = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const glassFragment = /* glsl */ `
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vWorld;
uniform float uTime;
uniform float uThickness;
uniform float uOpacity;
uniform vec3 uTint;
uniform vec3 uAttenuation;

vec3 studioEnv(vec3 dir) {
  vec3 d = normalize(dir);
  vec3 porcelain = vec3(0.957, 0.969, 0.984);
  vec3 wash = vec3(0.78, 0.88, 1.0);
  vec3 sky = mix(wash, porcelain, smoothstep(-0.35, 0.85, d.y));

  float key = pow(max(dot(d, normalize(vec3(0.42, 0.78, 0.46))), 0.0), 18.0);
  float fill = pow(max(dot(d, normalize(vec3(-0.62, 0.22, 0.74))), 0.0), 10.0);
  float rim = pow(max(dot(d, normalize(vec3(0.08, 0.18, 0.98))), 0.0), 8.0);
  float floorGlow = pow(max(-d.y, 0.0), 1.6);

  sky += vec3(1.0) * key * 1.35;
  sky += vec3(0.72, 0.86, 1.0) * fill * 0.55;
  sky += vec3(0.90, 0.96, 1.0) * rim * 0.28;
  sky += vec3(0.45, 0.68, 0.98) * floorGlow * 0.18;
  return sky;
}

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(vView);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(1.0 - ndv, 2.55);
  float rim = pow(1.0 - ndv, 5.4);
  float film = pow(1.0 - ndv, 1.35);

  vec3 R = reflect(-V, N);
  vec3 T = refract(-V, N, 0.724);
  if (dot(T, T) < 0.001) T = -R;

  vec3 envR = studioEnv(R);
  vec3 envT = studioEnv(T + N * 0.08);

  vec3 porcelain = vec3(0.93, 0.96, 1.0);
  vec3 ice = vec3(0.62, 0.82, 1.0);
  vec3 sapphire = uAttenuation;
  float depth = mix(0.28, 1.0, (1.0 - ndv) * uThickness);
  vec3 body = mix(porcelain, mix(ice, sapphire, 0.58), depth);
  body = mix(body, uTint, 0.22);
  body = mix(body, envT, 0.34);
  body = mix(body, envR, 0.16 + fresnel * 0.62);

  vec3 L1 = normalize(vec3(0.46, 0.84, 0.48));
  vec3 L2 = normalize(vec3(-0.58, 0.26, 0.76));
  vec3 L3 = normalize(vec3(0.12, 0.42, 0.90));
  float spec1 = pow(max(dot(reflect(-L1, N), V), 0.0), 128.0);
  float spec2 = pow(max(dot(reflect(-L2, N), V), 0.0), 42.0);
  float spec3 = pow(max(dot(reflect(-L3, N), V), 0.0), 18.0);

  vec3 irid = 0.5 + 0.5 * cos(6.28318 * (film * 1.65 + vec3(0.0, 0.31, 0.64) + uTime * 0.035));
  body = mix(body, body * irid * 1.12, 0.16 * film);

  vec3 col = body;
  col += vec3(1.0) * spec1 * 1.35;
  col += ice * spec2 * 0.42;
  col += vec3(0.86, 0.93, 1.0) * spec3 * 0.18;
  col += vec3(0.78, 0.90, 1.0) * rim * 0.48;
  col.r += fresnel * 0.03;
  col.b += fresnel * 0.07;

  float alpha = clamp(uOpacity * (0.78 + fresnel * 0.18 + spec1 * 0.08), 0.0, 0.98);
  gl_FragColor = vec4(col, alpha);
}
`;
