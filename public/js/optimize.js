// Optimizacija statičnog svijeta: isti neprozirni materijali dijele jedan objekt.
// Svijet ima ~2400 materijala, a samo ~300 različitih — dijeljenje smanjuje
// prebacivanje stanja na grafičkoj i memoriju. Prozirne materijale ne diramo
// jer im igra animira prozirnost (svjetla, mlaz fontane, sjaj škrinja).
export function shareMaterials(roots) {
  const cache = new Map();
  let before = 0;
  const key = (m) => [
    m.type,
    m.color ? m.color.getHex() : '',
    m.emissive ? m.emissive.getHex() : '',
    m.emissiveIntensity ?? '',
    m.map ? m.map.uuid : '',
    m.side,
    m.flatShading ? 1 : 0,
    m.vertexColors ? 1 : 0,
    m.fog ? 1 : 0,
    m.wireframe ? 1 : 0,
    m.depthWrite ? 1 : 0,
    m.userData?.razred || '', // površina za ultra grafiku
    m.polygonOffset ? `${m.polygonOffsetFactor}/${m.polygonOffsetUnits}` : '',
  ].join('|');
  const swap = (m) => {
    if (!m || m.transparent || m.userData?.unique) return m;
    if (m.type !== 'MeshLambertMaterial' && m.type !== 'MeshBasicMaterial' && m.type !== 'MeshStandardMaterial' && m.type !== 'MeshPhongMaterial') return m;
    before += 1;
    const k = key(m);
    const hit = cache.get(k);
    if (hit) {
      if (hit !== m) m.dispose();
      return hit;
    }
    cache.set(k, m);
    return m;
  };
  for (const root of [].concat(roots)) {
    root.traverse((o) => {
      if (!o.isMesh || o.userData?.uniqueMaterial) return;
      o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
    });
  }
  return { before, after: cache.size };
}
