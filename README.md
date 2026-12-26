# GithubBio

The portfolio site of Dinh Pham, served by GitHub Pages at https://phamkiendinh.github.io.

It is built with [Astro](https://astro.build): each project is a Markdown file, and the build turns
them into the home page cards and one case-study page per project. The output is plain static HTML
with a little JavaScript for the theme switch, the language filter and fade-in on scroll.

## Work on it

Needs Node.js 22.23.4 or newer (Astro 7's minimum).

```sh
npm install
npm run dev        # http://localhost:4321, reloads as you edit; shows draft projects too
npm run build      # static site in dist/
npm run preview    # serve dist/ to check the real build
npm run check      # type-check; CI runs it on every push
```

Or let a launcher do the install and open the browser: `./start.sh` (bash), or `start.exe` on
Windows. Both take `dev` (the default), `preview` (build if anything changed, then serve
`dist/`) or `build`, plus `--no-browser` and `--port <n>`.

Pushing to `main` builds and deploys the site with GitHub Actions
([.github/workflows/deploy.yml](.github/workflows/deploy.yml)). In the repository settings,
**Pages → Build and deployment → Source** must be set to **GitHub Actions**.

With Docker instead of Node: `docker compose up -d --build`, then open http://localhost:4321.

## Add or change a project

Add a file to [src/content/projects/](src/content/projects/). The front matter drives the card and
the top of the case study; the Markdown body is the case study itself.

```yaml
---
title: My Project
kind: Developer tool              # small label above the title
summary: One or two sentences for the card and the page description.
hue: 200                          # card colour, 0–360
order: 10                         # position on the home page
languages: [Python]               # used by the language filter
stack: [Python, FastAPI, SQLite]
highlights:
  - title: Short heading
    text: One sentence.
cover:                            # optional, shown at the top of the case study
  src: ../../assets/projects/my-project/main.png
  alt: What the screenshot shows
gallery:                          # optional, more screenshots
  - src: ../../assets/projects/my-project/detail.png
    alt: What it shows
    caption: Optional caption.
status: in-progress               # optional; default complete
draft: true                       # optional; drafts show in `npm run dev` only
---

## The idea
...
```

The schema is in [src/content.config.ts](src/content.config.ts); the build fails with a clear
message if a field is missing or wrong. Put screenshots in `src/assets/projects/<project>/`.
Astro resizes them and converts them to modern formats at build time.

Then run `npm run og` and commit `public/og/`: it makes the preview image shown when the case study is
shared. Do the same after changing a project's title, kind, summary or hue.

LivingDate, Notebook and ZooKeepers are drafts. Set `draft: false` and run `npm run og` to publish one.

## Other files

| Path | What it is |
|---|---|
| `src/pages/index.astro` | Home page: hero, projects with the filter, skills, contact |
| `src/pages/projects/[id].astro` | The case-study page template |
| `src/pages/404.astro` | Page shown for unknown addresses |
| `src/layouts/Base.astro` | `<head>` (SEO, Open Graph, JSON-LD), header, footer, theme script |
| `src/styles/global.css` | All styles. Colours use `light-dark()`, so one value covers both themes |
| `src/site.ts` | Name, role, links and the default description |
| `public/og.png`, `public/og/` | Preview images for links shared on social media: the site's and one per case study. Rebuild them with `npm run og` |
