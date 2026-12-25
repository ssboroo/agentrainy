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

// Fine falling rain streaks: instanced, ultra-slender, tapered glass lines.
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
void main() {
  // Across the width: soft anti-aliased edges, bright specular core.
  float across = abs(vUv.x - 0.5) * 2.0;
  // Taper: hair-thin at the top (trailing), slightly fuller toward the falling head.
  float taper = mix(1.0, 0.28, smoothstep(0.0, 1.0, vUv.y));
  float body = 1.0 - smoothstep(taper * 0.15, taper, across);

  // Along the length: fade in at the tail, soft head at the bottom.
  float tail = smoothstep(1.0, 0.55, vUv.y);
  float head = smoothstep(0.0, 0.06, vUv.y);
  float along = tail * head;
  // A gentle brightening toward the head where light gathers.
  float headGlow = smoothstep(0.45, 0.02, vUv.y);

  float core = pow(1.0 - across, 2.2);

  // On the pale alabaster canvas a white core disappears, so the glass body
  // carries a soft slate-blue refraction tone with a lighter lit edge.
  vec3 slate = vec3(0.30, 0.47, 0.66);
  vec3 skyBlue = vec3(0.24, 0.50, 0.74);
  vec3 lit = vec3(0.62, 0.78, 0.92);
  vec3 col = mix(slate, skyBlue, vTint * 0.6);
  col = mix(col, lit, core * 0.35 + headGlow * 0.15);

  float alpha = vOpacity * body * along * (0.78 + headGlow * 0.22);
  if (alpha < 0.003) discard;
  gl_FragColor = vec4(col, alpha);
}
`;

// Tiny glass water beads: instanced spheres with crisp Fresnel rim + specular glint.
export const beadVertex = /* glsl */ `
attribute float aOpacity;
attribute float aSoft;
varying vec3 vNormal;
varying vec3 vView;
varying float vOpacity;
varying float vSoft;
void main() {
  vOpacity = aOpacity;
  vSoft = aSoft;
  vec4 local = vec4(position, 1.0);
  vec3 n = normal;
  #ifdef USE_INSTANCING
    local = instanceMatrix * local;
    n = mat3(instanceMatrix) * n;
  #endif
  vec4 world = modelMatrix * local;
  vNormal = normalize(mat3(modelMatrix) * n);
  vView = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const beadFragment = /* glsl */ `
varying vec3 vNormal;
varying vec3 vView;
varying float vOpacity;
varying float vSoft;
void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(vView);
  float ndotv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(1.0 - ndotv, 2.6);
  float rim = pow(1.0 - ndotv, 5.0);

  vec3 L1 = normalize(vec3(0.45, 0.84, 0.55));
  vec3 L2 = normalize(vec3(-0.62, 0.42, 0.66));
  float spec1 = pow(max(dot(reflect(-L1, N), V), 0.0), 90.0);
  float spec2 = pow(max(dot(reflect(-L2, N), V), 0.0), 40.0);

  // Inverted highlight near the lower edge, like light focused through a water bead.
  float focus = pow(clamp(dot(N, normalize(vec3(-0.3, -0.8, 0.5))), 0.0, 1.0), 6.0);

  // Slate-blue glass rim so the tiny beads read on the pale background,
  // with a crisp white specular glint and focused highlight.
  vec3 slate = vec3(0.30, 0.47, 0.66);
  vec3 ice = vec3(0.62, 0.77, 0.90);
  vec3 col = mix(ice, slate, fresnel);
  float glint = clamp(spec1 * 1.2 + rim * 0.6, 0.0, 1.0);
  col = mix(col, vec3(1.0), glint);

  float glass = 0.08 + fresnel * 0.70 + rim * 0.25 + spec1 * 0.9 + spec2 * 0.2 + focus * 0.18;
  // Distant beads read as soft bokeh: gentler rim, softer overall.
  float softMask = mix(glass, 0.22 + fresnel * 0.3, vSoft);
  float alpha = vOpacity * softMask;
  if (alpha < 0.003) discard;
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
}
`;
