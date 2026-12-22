// Koja kvaliteta slike odgovara ovom uređaju. Samo prijedlog: bira igrač u postavkama.
export const KVALITETE = [
  ['low', 'Niska', 'Bez sjena i trave. Za stare mobitele i laptope, najmanje troši bateriju.'],
  ['medium', 'Srednja', 'Sjene i rjeđa trava. Za većinu mobitela i tableta.'],
  ['high', 'Visoka', 'Reljef kamena i drva, prirodniji ljudi, mekane sjene i gusta trava. Za laptope i jače tablete.'],
  ['ultra', 'Ultra', 'Sve s Visoke, još i pravo krzno i kosa, odrazi u lokvama, svjetlo lampi i sunčeve zrake. Za računala s jačom grafičkom karticom.'],
];

/** Naziv grafičke kartice kako ga preglednik otkriva ('' ako ga skriva). */
export function nazivGrafike(gl) {
  try {
    const x = gl.getExtension('WEBGL_debug_renderer_info');
    const s = String((x && gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || '');
    if (/swiftshader|llvmpipe|basic render/i.test(s)) return 'SwiftShader'; // crta procesor
    // „ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x…) Direct3D11 …)” → „NVIDIA GeForce RTX 3060”
    const m = s.match(/ANGLE \([^,]*, (?:ANGLE Metal Renderer: )?([^,(]*(?:\((?:R|TM)\)[^,(]*)*)/i);
    return (m ? m[1] : s).replace(/\((R|TM)\)/gi, '').replace(/\s*(Direct3D|OpenGL|Vulkan).*$/i, '').replace(/, or similar/i, '').replace(/\s+/g, ' ').trim();
  } catch {
    return '';
  }
}

export function predloziKvalitetu({ grafika = '', dodir = false, memorija = 8 } = {}) {
  if (/swiftshader|llvmpipe|software|basic render/i.test(grafika)) return 'low';
  if (dodir) return memorija && memorija <= 2 ? 'low' : 'medium';
  if (/\bRTX\b|\bGTX (9[6-9]0|1\d{3})|\bRX (4[78]0|5[5-9]0|[5-9]\d{3})|\bArc\b.*\b[AB]\d{3}|Apple M\d/i.test(grafika)) return 'ultra';
  if (/Intel.*\b(HD|UHD)\b|\bGMA\b|GeForce (GT|MX|[2-7]\d{2}M)\b/i.test(grafika)) return 'medium';
  return 'high';
}
