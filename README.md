# Sundial Harbor

A stylized 2D pixel-art archipelago adventure built with TypeScript, React, Tailwind CSS, HTML5 Canvas, and `localStorage` persistence.

## Local Development

```bash
npm install
npm run dev
```

## Verification

```bash
npm run lint
npm test
npm run build
```

## Deploying with GitHub Actions (GitHub Pages)

This repository includes `.github/workflows/deploy.yml` for automated deployment to GitHub Pages on every push to `main` or `master` (and manual runs via **Actions → Run workflow**), plus `.github/workflows/ci.yml` for pull request checks.

1. Push this repository to GitHub.
2. Open **Settings → Pages** in your GitHub repository and set **Source** to **GitHub Actions**.
3. Push to `main` (or trigger **Deploy Sundial Harbor to GitHub Pages** manually under the **Actions** tab).

The Vite build automatically switches to relative asset paths (`./`) when running in GitHub Actions so the game works on both project URLs (`https://<user>.github.io/<repo>/`) and custom domains with zero extra configuration.
