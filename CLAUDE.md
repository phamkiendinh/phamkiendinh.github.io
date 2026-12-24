# phamkiendinh.github.io

Portfolio site of Dinh Pham: plain HTML and CSS on GitHub Pages. No build step, no JavaScript, no dependencies.

- `index.html`: all content. `styles.css`: all styles. `fonts/`: self-hosted Be Vietnam Pro.
- Pushing to `main` publishes the site within a minute or two, so work on a branch.
- Preview: `python3 -m http.server`, then open http://localhost:8000.

## Rules

- Load nothing from other hosts: no CDN, no Google Fonts.
- Colours come from the variables at the top of `styles.css`. Check light and dark mode.
- Project cards get their colour from `style="--hue: N"`. White band text must keep 4.5:1 contrast,
  so don't raise the lightness of `--band`.
- Font weights available: 400, 600, 700, 800. Another weight needs new files in `fonts/`.
- Check at 375px and 1280px wide; the page must not scroll sideways.
