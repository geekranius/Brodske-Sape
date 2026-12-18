// Spremanje svijeta na igračev Google Drive (opcionalno).
// Koristi samo dozvolu "drive.file": igra vidi isključivo datoteke koje je sama napravila.
const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const GIS_SRC = 'https://accounts.google.com/gsi/client';

let gisPromise = null;
function loadGis() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (!gisPromise) {
    gisPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = GIS_SRC;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        gisPromise = null;
        reject(new Error('Ne mogu učitati Google prijavu. Provjeri internet.'));
      };
      document.head.appendChild(s);
    });
  }
  return gisPromise;
}

export class Drive {
  constructor(clientId) {
    this.clientId = clientId;
    this.token = null;
    this.expires = 0;
  }

  get available() {
    return !!this.clientId;
  }

  get signedIn() {
    return !!this.token && Date.now() < this.expires - 60000;
  }

  // Mora se pozvati iz klika (Google otvara prozor za prijavu).
  async signIn() {
    if (this.signedIn) return;
    await loadGis();
    await new Promise((resolve, reject) => {
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: this.clientId,
        scope: SCOPE,
        callback: (r) => {
          if (r.error) return reject(new Error('Google prijava nije uspjela: ' + r.error));
          this.token = r.access_token;
          this.expires = Date.now() + (Number(r.expires_in) || 3600) * 1000;
          resolve();
        },
        error_callback: (e) => reject(new Error(e?.type === 'popup_closed' ? 'Prijava je zatvorena.' : 'Google prijava nije uspjela.')),
      });
      client.requestAccessToken({ prompt: '' });
    });
  }

  async api(url, opts = {}) {
    if (!this.signedIn) throw new Error('Prijava na Google Drive je istekla.');
    const r = await fetch(url, { ...opts, headers: { authorization: `Bearer ${this.token}`, ...(opts.headers || {}) } });
    if (r.status === 401) {
      this.token = null;
      throw new Error('Prijava na Google Drive je istekla.');
    }
    if (!r.ok) throw new Error(`Google Drive greška (${r.status}).`);
    return r;
  }

  async list() {
    const q = encodeURIComponent("name contains 'Brodske šape' and mimeType = 'application/json' and trashed = false");
    const r = await this.api(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime)&orderBy=modifiedTime desc&pageSize=50`);
    return (await r.json()).files || [];
  }

  async download(fileId) {
    const r = await this.api(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`);
    return r.text();
  }

  // Vrati fileId. Ako datoteka više ne postoji (obrisana), napravi novu.
  async upload(name, text, fileId = null) {
    if (fileId) {
      try {
        await this.api(`https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=media`, {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: text,
        });
        return fileId;
      } catch (err) {
        if (!/\(404\)/.test(err.message)) throw err;
      }
    }
    const boundary = 'bs' + Math.random().toString(36).slice(2);
    const meta = { name: `Brodske šape - ${name}.json`, mimeType: 'application/json' };
    const body = `--${boundary}\r\ncontent-type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\ncontent-type: application/json\r\n\r\n${text}\r\n--${boundary}--`;
    const r = await this.api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {
      method: 'POST',
      headers: { 'content-type': `multipart/related; boundary=${boundary}` },
      body,
    });
    return (await r.json()).id;
  }
}
