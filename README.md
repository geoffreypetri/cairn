# Cairn

A minimal web app to keep track of projects. A project is a local folder containing an `index.md` file. Cairn opens that file and lets you edit it full screen, with light live Markdown rendering and automatic saving to disk. File contents are never stored in the browser.

## Run locally

```bash
npm install
npm run dev      # development server
npm test         # Vitest tests
npm run build    # production build in dist/
npm run preview  # serves the build (service worker included)
```

The PNG icons are generated from the SVGs in `public/icons/` with `node scripts/icons.mjs`, which requires Playwright.

## Deploy

The `.github/workflows/deploy.yml` workflow runs the tests, builds the app and publishes it to GitHub Pages on every push to `main`. In the repository settings, *Settings → Pages → Source* must be set to **GitHub Actions**.

## Supported browsers

Chrome and Edge on desktop, which provide the File System Access API (`showDirectoryPicker`). Other browsers show an unsupported-browser message.
