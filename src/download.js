import { SITE } from './config/archive.js';

const { owner, name, branch } = SITE.repo;
const enc = (p) => p.split('/').map(encodeURIComponent).join('/');

export const fmt = (b) =>
  b == null ? 'SIZE UNKNOWN'
  : b < 1024 ? `${b} B`
  : b < 1048576 ? `${(b / 1024).toFixed(1)} KB`
  : b < 1073741824 ? `${(b / 1048576).toFixed(1)} MB`
  : `${(b / 1073741824).toFixed(2)} GB`;

export function fileUrl(f) {
  if (f.url) return f.url;
  if (f.path) return `https://raw.githubusercontent.com/${owner}/${name}/${branch}/${enc(f.path)}`;
  return null;
}

export const fileName = (f) => f.name || (f.path || f.url || 'download').split('?')[0].split('/').pop();

let limitedUntil = 0; // ms timestamp; GitHub API unauthenticated limit is 60 requests/hour per IP

// Size and existence of a repo file. status: 'ok' | 'missing' | 'unknown'. Never throws.
export async function getMeta(f) {
  if (f.size != null) return { status: 'ok', size: f.size };
  if (!f.path || f.url) return { status: 'unknown', size: null };
  const key = `tr.meta.${f.path}`;
  try {
    const c = JSON.parse(sessionStorage.getItem(key));
    if (c && Date.now() - c.t < 6e5) return c.v;
  } catch { /* storage unavailable or empty */ }
  if (Date.now() < limitedUntil) return { status: 'unknown', size: null };
  try {
    const r = await fetch(`https://api.github.com/repos/${owner}/${name}/contents/${enc(f.path)}?ref=${encodeURIComponent(branch)}`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (r.status === 403 || r.status === 429) {
      limitedUntil = (Number(r.headers.get('x-ratelimit-reset')) || Date.now() / 1000 + 600) * 1000;
      return { status: 'unknown', size: null };
    }
    let v;
    if (r.status === 404) v = { status: 'missing', size: null };
    else if (!r.ok) return { status: 'unknown', size: null };
    else {
      const j = await r.json();
      v = Array.isArray(j) || j.type !== 'file' ? { status: 'missing', size: null } : { status: 'ok', size: j.size };
    }
    try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), v })); } catch { /* ignore */ }
    return v;
  } catch {
    return { status: 'unknown', size: null };
  }
}

// Fetches the whole file, verifies it, then hands it to the browser. Throws on any failure.
// Resolving means the complete bytes were received; the browser cannot confirm the user saved the file.
export async function download(f, onProgress) {
  const url = fileUrl(f);
  if (!url) throw new Error('no URL configured');
  let res;
  try { res = await fetch(url); } catch { throw new Error('network error or CORS blocked'); }
  if (!res.ok) throw new Error(res.status === 404 ? 'file not found in repository' : `HTTP ${res.status}`);

  const header = Number(res.headers.get('content-length')) || 0;
  const encoded = res.headers.get('content-encoding'); // compressed transfer makes content-length unusable for verification
  const chunks = [];
  let got = 0;
  if (res.body) {
    const rd = res.body.getReader();
    for (;;) {
      const { done, value } = await rd.read();
      if (done) break;
      chunks.push(value);
      got += value.length;
      onProgress?.(got, header || f.size || 0);
    }
  } else {
    const buf = new Uint8Array(await res.arrayBuffer());
    chunks.push(buf);
    got = buf.length;
  }
  if (!got) throw new Error('empty response');
  if (header && !encoded && got !== header) throw new Error(`incomplete: ${got} of ${header} bytes`);
  if (got < 512 && new TextDecoder().decode(chunks[0].slice(0, 40)).startsWith('version https://git-lfs')) {
    throw new Error('this is a Git LFS pointer, not the real file');
  }

  const href = URL.createObjectURL(new Blob(chunks, { type: f.mime || 'application/octet-stream' }));
  const a = document.createElement('a');
  a.href = href;
  a.download = fileName(f);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 3e4);
  return { name: fileName(f), bytes: got };
}
