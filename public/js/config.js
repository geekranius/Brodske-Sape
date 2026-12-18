// Postavke za igru kad NIJE pokrenuta s Cloudflarea (npr. Node server u LAN-u ili drugi statični hosting).
// Na Cloudflareu se sve čita iz /api/status, pa ovdje ne treba ništa mijenjati.
export const CONFIG = {
  // Adresa Cloudflare Workera igre (sobe za spajanje + zajednica), npr. 'https://brodske-sape.geekranius.workers.dev'.
  // Prazno = zajednica i spajanje kodom sobe nisu dostupni izvan Cloudflarea.
  cloudUrl: '',
  // Google OAuth Client ID za spremanje svijeta na Google Drive (nije tajna).
  googleClientId: '',
};
