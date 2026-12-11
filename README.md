# TEAM RED — Archive

Immersive 3D archive site. Vanilla JS, Three.js 0.170.0, GSAP 3.12.5, Vite 5.4.11.

## Run

```bash
npm install
npm run dev      # local dev server
npm run build    # production build into dist/
npm run preview  # serve the build locally
```

## Edit your content

Everything lives in `src/config/archive.js`: ten sections (title, description, visibility, files), the About text, the repo location and the contact link.

To attach a file, commit it to this repo (for example `files/tool.zip`) and add `{ path: 'files/tool.zip' }` to a section's `files`. Sections with no files show a disabled **NO FILE ASSIGNED** button.

### How downloads work

- Files are fetched from `raw.githubusercontent.com`, so the repository must be **public**.
- The size and existence of a file are read from the GitHub API when its card scrolls into view. That API allows 60 unauthenticated requests per hour per visitor IP, so results are cached for 10 minutes. If the limit is hit, the size shows as unknown and the download still works. Set `size` (bytes) on a file to skip the lookup.
- The whole file is received and verified (length check, Git LFS pointer check) before the browser is handed the save. "TRANSFER COMPLETE" means those bytes arrived. A browser cannot confirm what the user did with the save dialog.
- On any failure, you get an error message and an **OPEN DIRECT LINK** link instead of a success message.
- Git LFS files are not supported through raw URLs. GitHub rejects single files over 100 MB.

## Deploy

**GitHub Pages:** in the repo go to Settings, Pages, and set Source to **GitHub Actions**. `.github/workflows/deploy.yml` builds and publishes on every push to `main`.

**Vercel:** import the repo. Framework preset Vite, build command `npm run build`, output directory `dist`.

## Status

Stage 1. Not yet built or tested in a browser.

Included: config file, real downloads, loading screen, cinematic intro (once per session, skippable, replayable), 3D portal and tunnel transition, scroll-driven camera, ten independent sections, About, footer, reduced-motion handling, WebGL-failure fallback.

Planned next: ten unique 3D frames with hover rotation, detail view, sound, custom cursor, quality presets, bloom and motion blur.
