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
