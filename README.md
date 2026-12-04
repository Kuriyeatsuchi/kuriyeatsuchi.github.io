# yousefalsharif.me

Yousef Alsharif's portfolio: Astro + plain three.js, static, on GitHub Pages.

## Run it on your computer

    npm run dev            # http://localhost:4321 (add -- --host to open it on your phone)

## Publish

    npm run build && git push && git checkout main && git merge redesign && git push && git checkout redesign

Work happens on `redesign`; pushing `main` deploys (`.github/workflows/deploy.yml`).

## Where things live

- `src/content/`: all text, English (`site.ts`) and Arabic (`site.ar.ts`)
- `src/pages/`: one file per page (`ar/` holds the Arabic twins)
- `src/components/`, `src/layouts/Base.astro`: page sections, header, menus, footer
- `src/lib/`: browser code: `scene/` (3D, one file per shape in `shapes/`), `status/` (live Status page), `quality/`, `vessels/`, `mizan/`
- `src/styles/`: colours and type (`tokens.css`), shared classes (`global.css`)
- `scripts/`: run by hand: Library images, CV, link-preview image, `presence/` (laptop status for /status)
- `public/`: files served as they are

More detail and the design rules: `CLAUDE.md`. Facts and copy: `CONTENT.md` (private, not in git).
