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
  vec3 wash = vec3(0.902, 0.941, 1.0);
  vec3 mist = vec3(0.863, 0.922, 1.0);
  vec3 silver = vec3(0.72, 0.82, 0.94);
  vec3 cyan = vec3(0.376, 0.647, 0.980);
  vec3 sapphire = vec3(0.145, 0.388, 0.922);

  float horizon = smoothstep(-0.15, 0.95, uv.y);
  vec3 col = mix(wash, porcelain, horizon);
  col = mix(col, mist, 0.18 + uDive * 0.08 + uLens * 0.06);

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
  col += mix(silver, cyan, 0.45 + uLens * 0.25) * shaft * 0.55;
  col += sapphire * uDive * 0.03;

  float haze = noise(uv * 3.2 + vec2(uTime * 0.018, uScroll * 0.35));
  haze += noise(uv * 7.4 - vec2(uTime * 0.012, 0.0)) * 0.4;
  col += silver * haze * 0.03;
  col += cyan * haze * 0.025;

  float vignette = smoothstep(1.38, 0.22, length(p));
  col *= 0.94 + vignette * 0.06;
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
uniform float uMorph;
void main() {
  vec2 p = (vUv - 0.5) * 8.0;
  float r = length(p);
  float wave1 = sin(r * 4.4 - uTime * 1.25 - uSplash * 4.0);
  float wave2 = sin(p.x * 2.6 + uTime * 0.4) * cos(p.y * 2.4 - uTime * 0.32);
  float c = smoothstep(0.18, 1.0, 0.5 + 0.34 * wave1 + 0.22 * wave2);
  float mask = smoothstep(3.7, 0.15, r);
  vec3 silver = vec3(0.55, 0.70, 0.90);
  vec3 cyan = vec3(0.22, 0.48, 0.92);
  vec3 tint = mix(silver, cyan, c);
  float alpha = mask * (0.08 + c * 0.16 + uSplash * 0.08 + uMorph * 0.05);
  gl_FragColor = vec4(tint, alpha);
}
`;

export const rainStreakVertex = /* glsl */ `
attribute float aOpacity;
attribute float aTint;
varying vec2 vUv;
varying float vOpacity;
varying float vTint;
void main() {
  vUv = uv;
  vOpacity = aOpacity;
  vTint = aTint;
  vec4 local = vec4(position, 1.0);
  #ifdef USE_INSTANCING
    local = instanceMatrix * local;
  #endif
  vec4 world = modelMatrix * local;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const rainStreakFragment = /* glsl */ `
varying vec2 vUv;
varying float vOpacity;
varying float vTint;
uniform float uFade;
void main() {
  float across = abs(vUv.x - 0.5) * 2.0;
  float taper = mix(1.0, 0.28, smoothstep(0.0, 1.0, vUv.y));
  float body = 1.0 - smoothstep(taper * 0.15, taper, across);
  float tail = smoothstep(1.0, 0.55, vUv.y);
  float head = smoothstep(0.0, 0.06, vUv.y);
  float along = tail * head;
  float headGlow = smoothstep(0.45, 0.02, vUv.y);
  float core = pow(1.0 - across, 2.2);

  vec3 slate = vec3(0.22, 0.40, 0.68);
  vec3 cobalt = vec3(0.15, 0.39, 0.92);
  vec3 col = mix(slate, cobalt, vTint * 0.55);
  col = mix(col, vec3(0.75, 0.88, 1.0), core * 0.35 + headGlow * 0.18);

  float alpha = vOpacity * body * along * (0.78 + headGlow * 0.22) * uFade;
  if (alpha < 0.003) discard;
  gl_FragColor = vec4(col, alpha);
}
`;

export const morphVertex = /* glsl */ `
attribute vec3 aRain;
attribute vec3 aStudio;
attribute vec3 aDive;
attribute vec3 aLens;
attribute vec3 aMeta;
attribute vec3 aTint;
uniform float uTime;
uniform float uFlow;
uniform float uStudio;
uniform float uDive;
uniform float uLens;
uniform float uRain;
uniform float uIntro;
uniform vec2 uPointer;
uniform vec3 uOffset;
uniform float uMobile;
uniform float uLogoScale;
varying vec3 vNormal;
varying vec3 vView;
varying float vMorph;
varying float vSeed;
varying float vTint;

void main() {
  float aSeed = aMeta.x;
  float aSpeed = aMeta.y;
  float aScale = aMeta.z;
  vSeed = aSeed;
  float wSum = max(0.0001, uStudio + uDive + uLens);
  float formed = min(1.0, wSum) * (1.0 - uRain) * uIntro;
  float morph = formed * formed * (3.0 - 2.0 * formed);
  vMorph = morph;
  vTint = (aTint.x * uStudio + aTint.y * uDive + aTint.z * uLens) / wSum;

  float rainY = aRain.y - uFlow * aSpeed;
  rainY = mod(rainY + 5.2, 10.4) - 5.2;
  vec3 rain = vec3(
    aRain.x + sin(uTime * 0.45 + aSeed * 6.2831) * 0.08 + uPointer.x * 0.16,
    rainY,
    aRain.z + uPointer.y * 0.07
  );

  vec3 logoLocal = (aStudio * uStudio + aDive * uDive + aLens * uLens) / wSum;
  float breath = 1.0 + sin(uTime * 1.12 + aSeed * 3.4) * 0.016 * morph;
  logoLocal.xy *= breath * uLogoScale;
  vec3 logo = logoLocal + uOffset;

  vec3 pos = mix(rain, logo, morph);

  vec2 pointer = vec2(uPointer.x * 3.4, -uPointer.y * 2.1);
  vec2 delta = pos.xy - pointer;
  float dist = length(delta);
  float radius = mix(1.45, 0.85, morph);
  if (dist < radius) {
    float push = (1.0 - dist / radius) * mix(0.26, 0.1, morph);
    pos.xy += (delta / (dist + 0.0001)) * push;
  }

  float bead = mix(aScale * mix(1.05, 1.28, 1.0 - uMobile), aScale * mix(0.92, 1.12, 1.0 - uMobile), morph);
  vec3 stretched = position * vec3(bead, mix(bead * 1.62, bead, morph), bead);
  vec3 n = normal;

  vec4 world = modelMatrix * vec4(pos + stretched, 1.0);
  vNormal = normalize(mat3(modelMatrix) * n);
  vView = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const morphFragment = /* glsl */ `
varying vec3 vNormal;
varying vec3 vView;
varying float vMorph;
varying float vSeed;
varying float vTint;
uniform float uTime;

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(vView);
  float ndotv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(1.0 - ndotv, 2.4);
  float rim = pow(1.0 - ndotv, 5.0);

  vec3 L1 = normalize(vec3(0.42, 0.86, 0.48));
  vec3 L2 = normalize(vec3(-0.62, 0.28, 0.72));
  float spec1 = pow(max(dot(reflect(-L1, N), V), 0.0), 96.0);
  float spec2 = pow(max(dot(reflect(-L2, N), V), 0.0), 36.0);

  vec3 ice = vec3(0.72, 0.84, 0.98);
  vec3 cyan = vec3(0.38, 0.65, 0.98);
  vec3 sapphire = vec3(0.11, 0.31, 0.85);
  vec3 highlight = vec3(0.96, 0.98, 1.0);
  vec3 rainBody = mix(cyan, sapphire, 0.35 + vSeed * 0.45);
  vec3 logoBody = mix(sapphire, mix(cyan, highlight, vTint * 0.55), clamp(vTint, 0.0, 1.0));
  vec3 body = mix(rainBody, logoBody, vMorph);

  float film = pow(1.0 - ndotv, 1.3);
  vec3 irid = 0.5 + 0.5 * cos(6.28318 * (film * 1.7 + vec3(0.0, 0.31, 0.64) + uTime * 0.05 + vSeed));
  body = mix(body, body * irid * 1.2, 0.22 * film);
  body += cyan * (0.035 + 0.025 * sin(uTime * 1.35 + vSeed * 10.0)) * vMorph;

  vec3 col = mix(body, highlight, fresnel * 0.48);
  col += vec3(1.0) * spec1 * 1.15 + cyan * spec2 * 0.35;
  col += ice * rim * 0.42;

  float alpha = mix(0.72, 0.98, vMorph) + fresnel * 0.12 + spec1 * 0.12;
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
}
`;

export const emblemVertex = /* glsl */ `
uniform float uTime;
uniform float uBreath;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vLocal;
void main() {
  float wave = sin(position.y * 3.4 - uTime * 1.6) * 0.012 * uBreath;
  vec3 displaced = position + normal * wave;
  vec4 world = modelMatrix * vec4(displaced, 1.0);
  vLocal = position;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vView = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const emblemFragment = /* glsl */ `
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vLocal;
uniform float uTime;
uniform float uOpacity;
uniform vec3 uTint;
void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(vView);
  float ndotv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(1.0 - ndotv, 2.2);
  vec3 L1 = normalize(vec3(0.45, 0.84, 0.5));
  float spec = pow(max(dot(reflect(-L1, N), V), 0.0), 120.0);
  float film = pow(1.0 - ndotv, 1.35);
  vec3 irid = 0.5 + 0.5 * cos(6.28318 * (film * 1.8 + vec3(0.0, 0.33, 0.67) + uTime * 0.04));
  vec3 col = mix(uTint, vec3(0.92, 0.97, 1.0), fresnel * 0.7);
  col = mix(col, col * irid * 1.15, 0.24);
  col += vec3(1.0) * spec * 1.1;
  float alpha = uOpacity * (0.42 + fresnel * 0.5 + spec * 0.18);
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(col, alpha);
}
`;
