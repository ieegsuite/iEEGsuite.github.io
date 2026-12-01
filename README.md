# iEEGsuite

Visualization tools to plan and review human intracranial EEG. Live at https://ieegsuite.github.io/

**For intracranial EEG planning and review. Not intended to replace physician assessment or not approved for clinical use.**

| Tool | What it does | File | Guide |
|---|---|---|---|
| **iEEGmap** | Interactive 2D planning of intracranial EEG electrodes on a brain figure. | `.ieegmap` | [docs/iEEGmap.md](docs/iEEGmap.md) |
| **iEEGreview** | Review results per contact on the patient's T1 (shapes and colors per finding). | `.ieegrev` | [docs/iEEGreview.md](docs/iEEGreview.md) |

The welcome page has one section per tool: start new, restore or discard the previous session, or import a saved file. iEEGmap began as sEEGmap (https://seegmap.github.io), which stays online as the original version. iEEGmap still opens old `.seegmap` and `.seegplan` files.

## Privacy
Everything runs in your browser; plans, T1 images and results are never uploaded. Sessions are kept in this browser (IndexedDB) until you discard them or clear the site data. Fonts and libraries are bundled, so the pages make no third-party requests. iEEGreview scrubs identifying T1 header fields and file names on load; see its guide for limits (the face is not yet removed from the T1).

## Repository layout
```
src/, index.html   iEEGsuite welcome page and iEEGmap (React, TypeScript, Vite)
public/review/     iEEGreview (plain JavaScript; copied as-is into the site)
public/plan/       redirect to the welcome page
docs/              guides for each tool
.github/workflows  builds and deploys to GitHub Pages
```

## Develop and deploy
- `npm install`, then `npm run dev` for a local server, `npm run build` for the site in `dist/`.
- Deployment: in the repository settings, Pages > Build and deployment > Source: **GitHub Actions**. Every push to `main` builds and publishes the site.
- The planner data (brain figures, anatomy library) is in `public/`; contact details on the welcome page are in `public/app-config.json`.

## Author
Serdar Akkol, MD PhD | serdarakkol [a] gmail.com
