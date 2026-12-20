// Node ne zna za import map iz index.html: „three” vodi na vendoranu kopiju.
const THREE_URL = new URL('../../public/vendor/three.module.js', import.meta.url).href;
export async function resolve(spec, ctx, next) {
  if (spec === 'three') return { url: THREE_URL, shortCircuit: true };
  return next(spec, ctx);
}
