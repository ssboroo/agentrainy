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
