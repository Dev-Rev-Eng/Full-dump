// ===== TEAM RED — archive configuration. This is the only file you need to edit. =====

export const SITE = {
  // Downloads resolve to https://raw.githubusercontent.com/<owner>/<name>/<branch>/<path>
  // (the repository must be public for visitors to download from it).
  repo: { owner: 'Dev-Rev-Eng', name: 'Full-dump', branch: 'main' },
  contact: 'https://github.com/Dev-Rev-Eng', // swap for a mailto: or a Discord/Telegram link
  about: {
    heading: 'WHO WE ARE',
    text: 'TEAM RED — A DIGITAL SPACE FOR EXPLORATION, LEARNING, RESEARCH, AND CREATIVE DEVELOPMENT.',
    blocks: [
      { title: 'BLOCK ONE', text: 'Edit this text in src/config/archive.js.' },
      { title: 'BLOCK TWO', text: 'Edit this text in src/config/archive.js.' },
      { title: 'BLOCK THREE', text: 'Edit this text in src/config/archive.js.' },
    ],
  },
};

/*
  Each section is independent. Fields:
    title, description  free text
    visible             false hides the section from the site
    files               array of files; each file is ONE of:
      { path: 'files/tool.zip' }                    file inside this repo (via raw.githubusercontent.com)
      { url: 'https://example.com/tool.zip' }       any direct link (must allow CORS for progress and verification)
    optional per file:  name (shown and saved as), size (bytes, skips the GitHub API lookup), mime
  A section with no files shows a disabled NO FILE ASSIGNED button. Nothing fake is ever shown.

  Example:
    S('01', { title: 'MY TOOL', description: 'What it is.', files: [{ path: 'files/tool.zip' }, { path: 'files/readme.pdf' }] }),
*/
const S = (n, o = {}) => ({
  visible: true,
  title: `RED ARCHIVE ${n}`,
  description: 'Edit this description in src/config/archive.js.',
  files: [],
  ...o,
  id: `red-archive-${n}`,
  number: n,
});

export const SECTIONS = [
  S('01'),
  S('02'),
  S('03'),
  S('04'),
  S('05'),
  S('06'),
  S('07'),
  S('08'),
  S('09'),
  S('10'),
];
