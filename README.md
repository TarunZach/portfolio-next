# Tarun Zacharias — Portfolio

Scroll through a 1969 Mustang Mach 1 to explore my stack, experience and projects. The car, engine and six gear pairs are procedural Three.js meshes. A WebGL shader turns the scene into ASCII using a local Geist Mono glyph atlas.

Drag the car to rotate it. Click the driver’s window or use the window button to lower the glass and meet the driver. Repeat to return to the full car.

The static export includes text illustrations of the same meshes for reduced motion, short viewports and browsers without WebGL. All six roles are readable without JavaScript.

## Stack

- Next.js static export
- React + TypeScript
- Three.js for the model and rendering
- Anime.js for scroll easing and the taillight pulse
- GitHub Pages deployment via GitHub Actions

## Local development

```bash
npm install
npm run dev
```

## Editing

Update roles in `app/experience.ts` and the skills, project descriptions, repository URLs and contact links in `app/portfolio.tsx`. Each project highlights the corresponding entry in `projectParts` in `app/scene.ts`.

The scroll positions are in `app/stage.tsx`. Camera positions and moving parts are in `app/scene.ts`. The model is shared between the WebGL renderer and the static export, so model changes appear in both views after rebuilding.

## Deployment

In **Settings → Pages → Build and deployment**, select **GitHub Actions** as the source. Push to `main` to build and publish the site. The workflow in `.github/workflows/deploy.yml` reads the Pages path at build time, so renaming the repository requires a new build but no configuration edits.

For the `TarunZach` account, the repository `tarunzach.github.io` serves the root site at `https://tarunzach.github.io/`. Keeping `portfolio-next` places the site at `https://tarunzach.github.io/portfolio-next/`.

### Publishing from a branch

To manage the build locally, disable the deployment workflow and run `npm run build` for the root site or `PAGES_BASE_PATH=/portfolio-next npm run build` for the project site. Publish the **contents** of `out/`, including `.nojekyll` and `_next/`, at the root of a dedicated branch such as `gh-pages`. Select **Deploy from a branch** and that branch's **/(root)** folder in Pages settings. Repeat the build and publish steps after each change.
