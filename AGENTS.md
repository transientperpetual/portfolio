# Working on Ankit Jangid’s portfolio

Start with [state.md](state.md) for the current handoff. Run `git status --short --branch` and inspect relevant diffs before editing. Preserve unrelated local work. [README.md](README.md) covers setup and hosting. The phase reports under `docs/` record individual experiments and include runnable checks. Later phases can supersede earlier findings.

## Run locally

- Use Node.js **22.12+** and npm. Run `npm ci` for a fresh checkout, then `npm run dev` (Turbopack, localhost:3000). Commit lockfile changes with dependency changes.
- The homepage works offline from Notion. For real articles set `NOTION_TOKEN` and `NOTION_PROJECTS_DB_ID` in untracked `.env.local` and restart. Keep credentials server-side. Local fixtures are available below.
- Set `NEXT_PUBLIC_WEBSITE_URL` to the full origin before building for production. Use `npm run build` then `npm start`. Stop the dev server first or use a separate checkout because both use `.next/`. Articles need a Next.js runtime.

## Find the change

This is a single Next.js 15 App Router application with React 19 and Tailwind CSS 4. Follow the surrounding TS/TSX or JS/JSX style. Keep data fetching and static markup on the server. Limit client components to interactive parts.

| Change | Start here |
| --- | --- |
| Site shell, global styles, loading UI | `app/layout.tsx`, `app/globals.css`, `app/loading.tsx`, `app/work/loading.tsx` |
| Bio, links, portrait switcher | `app/page.tsx`, `components/SocialLinks.tsx`, `components/Universes.tsx`, `lib/portraits.ts` |
| Work / Tech Stack navigation, motion preference | `components/Tabs.tsx` owns local state. Preserve the skip link target `#portfolio` and keyboard focus. |
| Tech Stack content and layout | `components/TechStack.tsx` and `components/TechStack.module.css` |
| Project order, card copy, grid | `lib/portfolio.ts` → `components/work/WorkSection.tsx` → `ProjectCard.tsx` |
| Article data, markup, typography | `lib/notion.js`, `lib/projects.mjs`, `app/work/[slug]/page.jsx`, `components/RenderNotion.jsx`, `app/work/[slug]/article.module.css` |
| Metadata and generated routes | `lib/seo.ts`, `app/sitemap.ts`, `app/robots.ts`, `app/share/[slug]/route.tsx` |

## Adding or changing a project

1. Check the Notion slug. The reader slugifies the **first** plain-text segment of `Name` with lowercase and strict mode. The first matching row in ascending `Order` wins. `Executed` supplies the optional display date. Renaming a page can break existing links.
2. For a featured project, add its slug, display title, caption, description and model key to `lib/portfolio.ts`. This list drives the homepage, sitemap and project sharing images. **Any named Notion page with a valid slug can be read directly**, including unlisted pages. Keep the database public-content only.
3. Add `public/<model>.glb` and `public/previews/<model>.png` (320 × 240). Register the scene’s dynamic import in `ModelPreview.tsx`. Match the GLB node names and materials in the corresponding scene. Existing mappings are `mini_mechanics` → A, `mini_cs` → B, `pi` → C, `cb350_guard` → D in `components/work/Project{A,B,C,D}Canvas.jsx`.
4. Check the link, live scene, still preview and generated share image. Review fixture slugs and expected project counts in the browser and SEO checks.

### Preview lifecycle

`ProjectThumbnail.tsx` waits for motion preferences, loads the scene within 240 px of the viewport and tracks actual visibility separately. Keep Three.js behind the lazy import. Reuse decoded assets across tab changes. Reduced motion, paused previews, missing WebGL2 and failed scenes use the PNG. Keep the article link usable independently of the canvas.

`ProjectCanvas.tsx` shares Draco decoding and HDR lighting, handles rotation and dragging, and stops frames offscreen. `useBatchedParts.ts` merges compatible solid meshes. Check outlines, transparency and animations after geometry changes. `next.config.ts` generates portrait variants and copies decoder binaries during dev/build. Production also generates content-addressed copies under `public/portfolio-assets/`. Use `lib/assets.ts` to resolve their URLs and keep loader and preload paths identical. Edit source assets and configuration, leaving generated files and the tracked Draco license intact. Verify a matching build with [the asset check](docs/phase-6/check-assets.mjs).

### Article lifecycle

- [Article caching](docs/phase-7/README.md) uses a persistent five-minute metadata index and on-demand ISR. Keep expiring file URLs out of cached HTML. `lib/media.mjs` constructs revisioned URLs and `app/media/[slug]/[id]/route.js` resolves them. Test changes with `docs/phase-7/check.mjs`.
- React `cache` shares metadata lookup with the page. The body reads blocks inside Suspense. Missing slugs use `notFound()`, absent credentials display the noindex unavailable message, and upstream exceptions must propagate to preserve the last good ISR page.
- Keep Work and Tech Stack server-rendered slots of Tabs. ModelPreview consumes its motion context. Use the [Web Vitals check](docs/phase-8/README.md) when changing boundaries.
- Extend block rendering in `RenderNotion.jsx`. Keep KaTeX trust disabled and Mermaid lazy and strict in `MermaidComponent.jsx`. Add representative blocks to the article fixture.
- Share images are built from local files. Unlisted articles use the home image. Without a configured production origin or Vercel fallback, the sitemap is empty and absolute sharing and canonical URLs are omitted.

## Verify changes

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` for application changes. The Node tests in `tests/projects.test.mjs` cover the reader. [CI](.github/workflows/nextjs.yml) also checks production metadata with a fixture and does not deploy.

Use a pull request for main. Keep the [check names and branch rules](.github/rulesets/README.md) in sync. After a fresh production build, run `npm run test:preview` for the Chrome suite against a local fixture.

Choose additional checks by feature. Each linked report includes setup or commands.

- **Homepage UI** — [grid](docs/phase-2-1/README.md), [Tech Stack](docs/phase-2-3/README.md), [keyboard and motion](docs/phase-2-5/README.md). Check narrow phones and tablet breakpoints.
- **3D** — [fallback checks](docs/phase-1-5/README.md) and [production benchmark](docs/phase-1-8/README.md). Exercise scroll, drag, tab switching and reduced motion.
- **Articles** — [fixture and browser check](docs/phase-2-4/README.md). Exercise a valid slug, unknown slug and a server without credentials.
- **Search and sharing** — [production SEO fixture](docs/phase-3/README.md). Use the specified build origin and its own fixture server.

Report checks run and any gaps. Update [state.md](state.md) when priorities, blockers or work in progress change. Keep durable architecture and command changes here.
