# AGENT.md

Guidance for AI coding agents working in this repository: what the site is, how to run it,
and the rules for changing it.

## What this is

The public portfolio site of Dinh Pham, served by GitHub Pages at
https://phamkiendinh.github.io. It is an **Astro 7** static site (Node.js 22.23.4 or newer).
Each project is a Markdown file; the build turns them into the home-page cards and one
case-study page per project. The output is plain HTML with a little JavaScript for the
theme switch, the language filter and fade-in on scroll.

Pushing to `main` deploys through `.github/workflows/deploy.yml`, which runs `npm ci`,
`npm run check`, `npm run build` and the tests. **Everything here is public.**

## Commands

```bash
start.exe                        # Windows one-click: npm install if needed, dev server, browser
./start.sh [dev|preview|build] [--no-browser] [--port <n>]   # the same in bash; keep it and launcher/start.cs in step
C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe /nologo /optimize /target:exe /win32icon:launcher\bio.ico /out:start.exe launcher\start.cs
                                 # rebuild start.exe after editing launcher/start.cs (C# 5, built into Windows)

npm run dev        # http://localhost:4321, live reload; drafts are shown
npm run build      # static site in dist/; drafts are left out
npm run preview    # serve dist/
npm run check      # astro check (types and content schema); CI fails on errors
npm test           # astro build, then tests/site.test.mjs on dist/: every live project has a page, drafts never leak,
                   # internal links and images resolve, alt text, SEO tags, share images, sitemap, nothing private published
npm run og         # regenerate the share images (public/og.png, public/og/<project>.jpg) and apple-touch-icon.png
```

`start preview` builds first when anything in `src`, `public`, `scripts` or the config files
is newer than `dist/index.html`.

Before finishing a change, run `npm run check` and `npm test` (which builds). Both must pass,
as they do in CI.

## Layout

| Path | Role |
|---|---|
| `src/content/projects/*.md` | One file per project. Front matter drives the card and the case-study header; the body is the case study |
| `src/content.config.ts` | Zod schema for the front matter. The build fails on a missing or wrong field |
| `src/lib/projects.ts` | `getProjects()` (sorted by `order`, drafts only in dev) and the language list for the filter |
| `src/pages/index.astro` | Home page: hero, projects with the filter, skills, contact |
| `src/pages/projects/[id].astro` | Case-study template |
| `src/layouts/Base.astro` | `<head>` (SEO, Open Graph, JSON-LD), header, footer, theme script |
| `src/site.ts` | Name, role, links, default description |
| `src/styles/global.css` | All styles. Colours use `light-dark()` so one value serves both themes |
| `src/assets/projects/<project>/` | Screenshots; Astro resizes and converts them at build time |
| `public/` | Copied to the site as is: `favicon.svg`, `robots.txt`, and the images `npm run og` makes: `og.png`, `og/<project>.jpg`, `apple-touch-icon.png` |
| `launcher/` | `start.cs` and `bio.ico` for `start.exe` (not in `public/`, so never deployed) |

## Rules

- **Public content.** Never add secrets, private contact details, internal hostnames or
  screenshots that show real customer data, keys or tokens. Check screenshots before
  adding them.
- **Drafts stay drafts until the owner publishes them.** `draft: true` projects appear only
  in `npm run dev`. Don't flip a draft to `false` unless asked.
- **Schema first.** A new front-matter field goes into `src/content.config.ts` with a
  default or `.optional()`, so existing project files keep building.
- **Images go through Astro.** Put screenshots in `src/assets/projects/<project>/` and
  reference them from front matter with relative paths, not from `public/`.
- **Share images are committed, not built.** After adding or publishing a project, or changing its title, kind,
  summary or hue, run `npm run og` and commit `public/og/`. The tests catch a missing or leftover image, but not
  one with old text on it.
- **Page scripts go inside `<Base>`.** After it, Astro writes them behind `</html>`.
- **Fonts.** `BVP Fallback` in `global.css` is a system font sized like Be Vietnam Pro, so text doesn't jump when
  the web font arrives. A new font weight in `Base.astro` needs one there too. Don't preload the fonts: measured
  on slow 4G, it delays the first paint.
- **Keep it static.** No server code, no client framework. Small inline scripts only, as
  today.
- **Accessibility.** Every image needs real `alt` text. Keep colour contrast working in both
  themes. A project's colour goes through `bandStyle()` in `src/lib/projects.ts`, which darkens bright hues
  until white text is readable on them; don't set `--hue` by hand.
- **Versions named in a case study** (Next.js 16, Spring Boot 4…) go out of date when that project is upgraded;
  check them against its `package.json`, `pom.xml` or `requirements.txt` when editing.
- Writing on the site uses the owner's name as **Dinh Pham**.

## Docker

`docker compose up -d --build` must work from a fresh clone, with no other setup. When you add a file the app needs
at run time, a dependency or a setting, update `Dockerfile`, `.dockerignore` and `docker-compose.yml` too, and
start the image to check. Never bake secrets or user data into an image.

## Test validation (required)

A change is not done until its tests have run and passed. Run them after every change,
however small:

```bash
npm run check && npm test    # type check, then astro build + 17 tests on dist/
```

- **CI runs the same tests.** `.github/workflows/test.yml` runs them on every push and pull request. A new test command goes there too.
- **Scratch data only.** The tests read only the built `dist/`.
- **Report the result.** Name the commands you ran and the pass/fail counts, or paste the
  failure. Never write "should pass" for something you did not run.
- **New behavior gets a test; a bug fix gets a test that fails without the fix.** Changed
  behavior means the tests change in the same commit.
- **Never delete, skip, disable or loosen a test to make it pass**. If you think a test
  is wrong, say why before changing it.
- **Say what is not covered.** If part of a change cannot be checked automatically (layout, theme, how a page reads),
  say what you checked by hand and what you could not check.

## Commits

Commits are written as the user, with no AI attribution.
