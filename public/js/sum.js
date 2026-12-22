// Šum u prostoru svijeta: razbija ponavljanje tekstura na velikim površinama.
export const SUM_GLSL = `
float bsHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float bsSum(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(bsHash(i), bsHash(i + vec2(1.0, 0.0)), f.x), mix(bsHash(i + vec2(0.0, 1.0)), bsHash(i + vec2(1.0, 1.0)), f.x), f.y);
}`;
