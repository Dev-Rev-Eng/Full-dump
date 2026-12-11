import { SITE, SECTIONS } from './config/archive.js';
import { fileUrl, fileName, fmt, getMeta, download } from './download.js';

const $ = (s) => document.querySelector(s);
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

function toast(msg, bad) {
  const t = el('div', `toast${bad ? ' bad' : ''}`, msg);
  t.setAttribute('role', bad ? 'alert' : 'status');
  $('#toasts').append(t);
  setTimeout(() => t.remove(), bad ? 8000 : 4500);
}

function fileRow(f) {
  const row = el('div', 'f');
  const size = el('span', 's', 'CHECKING…');
  const btn = el('button', 'dl', 'DOWNLOAD');
  btn.type = 'button';
  const bar = el('progress');
  bar.hidden = true;
  row.append(el('span', 'n', fileName(f)), size, btn, bar);

  const url = fileUrl(f);
  if (!url) {
    btn.disabled = true;
    size.textContent = 'NO URL SET';
    return { row, load() {} };
  }
  btn.onclick = async () => {
    btn.disabled = true;
    bar.hidden = false;
    bar.removeAttribute('value');
    row.querySelector('a')?.remove();
    try {
      const d = await download(f, (got, total) => { if (total) { bar.max = total; bar.value = Math.min(got, total); } });
      toast(`TRANSFER COMPLETE — ${d.name} (${fmt(d.bytes)}) received and handed to your browser`);
    } catch (e) {
      toast(`DOWNLOAD FAILED — ${fileName(f)}: ${e.message}`, true);
      const a = el('a', '', 'OPEN DIRECT LINK');
      a.href = url; a.target = '_blank'; a.rel = 'noopener';
      row.append(a);
    } finally {
      btn.disabled = false;
      bar.hidden = true;
    }
  };
  return {
    row,
    async load() {
      const m = await getMeta(f);
      size.textContent = m.status === 'missing' ? 'NOT FOUND IN REPO' : fmt(m.size);
      if (m.status === 'missing') btn.disabled = true;
    },
  };
}

export function buildSite() {
  $('#yr').textContent = new Date().getFullYear();
  $('#gh').href = `https://github.com/${SITE.repo.owner}/${SITE.repo.name}`;
  $('#ct').href = SITE.contact;
  $('#about h2').textContent = SITE.about.heading;
  $('#about .lead').textContent = SITE.about.text;
  for (const b of SITE.about.blocks) {
    const d = el('div', 'blk');
    d.append(el('h3', '', b.title), el('p', '', b.text));
    $('#blocks').append(d);
  }

  // File sizes are looked up lazily, only when a card scrolls into view (saves GitHub API quota).
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      io.unobserve(en.target);
      en.target._load?.();
    }
  }, { rootMargin: '200px' });

  SECTIONS.filter((s) => s.visible !== false).forEach((s, i) => {
    const card = el('article', `card v${(i % 10) + 1}`);
    card.id = s.id;
    card.append(el('div', 'num', s.number), el('h3', '', s.title), el('p', '', s.description));
    const files = el('div', 'files');
    const loaders = [];
    if (!s.files.length) {
      const b = el('button', 'dl', 'NO FILE ASSIGNED');
      b.disabled = true;
      files.append(b);
    }
    for (const f of s.files) {
      const r = fileRow(f);
      loaders.push(r.load);
      files.append(r.row);
    }
    card._load = () => loaders.forEach((l) => l());
    card.append(files);
    $('#cards').append(card);
    io.observe(card);
  });
}
