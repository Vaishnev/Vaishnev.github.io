# vaishnev.github.io

My portfolio site. Plain HTML, CSS and TypeScript built with Vite, with three.js for the particle background, Motion for animation and Lenis for smooth scrolling. Fonts are self-hosted.

## Development

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## Deploy

Pushing to `main` builds the site and publishes it to GitHub Pages through `.github/workflows/deploy.yml`.

## Structure

- `index.html` – all sections
- `src/tokens.css`, `src/base.css`, `src/style.css` – design tokens, base styles, layout
- `src/main.ts` – page wiring: smooth scroll, the work reel, Experience timeline, contact form
- `src/scene.ts`, `src/galaxy.ts` – three.js background
- `src/reveal.ts` – hero sketch and deploy slider
- `src/rails.ts` – the track under the work reel and the Experience timeline
- `src/fx.ts`, `src/extras.ts` – tilt, text effects, case-study panels
- `public/` – images and the resume

The contact form posts to [Web3Forms](https://web3forms.com).
