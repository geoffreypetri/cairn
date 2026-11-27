# Cairn

Webapp minimaliste pour suivre des projets. Un projet est un dossier local contenant un fichier `index.md`. Cairn l'ouvre et permet de l'éditer en plein écran, avec un rendu Markdown léger et un enregistrement automatique sur le disque. Le contenu des fichiers n'est jamais stocké dans le navigateur.

## Lancer en local

```bash
npm install
npm run dev      # serveur de développement
npm test         # tests Vitest
npm run build    # build de production dans dist/
npm run preview  # sert le build (service worker compris)
```

Les icônes PNG sont générées à partir des SVG de `public/icons/` avec `node scripts/icons.mjs`, qui nécessite Playwright.

## Déployer

Le workflow `.github/workflows/deploy.yml` lance les tests, construit l'appli et la publie sur GitHub Pages à chaque push sur `main`. Dans les réglages du dépôt, *Settings → Pages → Source* doit être réglé sur **GitHub Actions**.

## Navigateurs compatibles

Chrome et Edge sur ordinateur, qui proposent la File System Access API (`showDirectoryPicker`). Les autres navigateurs affichent un message d'incompatibilité.
