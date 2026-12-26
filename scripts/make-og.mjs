// Renders the images that are not screenshots:
//   public/og.png              preview image shown when the site is shared (1200×630)
//   public/og/<project>.jpg    the same for each published case study
//   public/apple-touch-icon.png
// Run with `npm run og` after changing the text below or a project's title, kind, summary, hue or
// draft state, and commit the images. They are committed, not built in CI, so they use this computer's fonts.
import sharp from 'sharp';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const publicDir = new URL('public/', root);
const contentDir = new URL('src/content/projects/', root);
const font = "'Be Vietnam Pro', 'Segoe UI', Arial, sans-serif";

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The shared frame: background, logo and address. `body` goes in between. */
const frame = ([from, middle, to], glow, logo, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${from}"/><stop offset=".55" stop-color="${middle}"/><stop offset="1" stop-color="${to}"/>
    </linearGradient>
    <radialGradient id="glow" cx=".85" cy=".1" r=".6">
      <stop offset="0" stop-color="${glow}" stop-opacity=".55"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <g font-family="${font}">
    <rect x="96" y="96" width="76" height="76" rx="20" fill="#fff"/>
    <text x="134" y="148" font-size="34" font-weight="800" text-anchor="middle" fill="${logo}">DP</text>
    ${body}
  </g>
</svg>`;

function siteImage() {
  const tags = ['Java', 'Python', 'TypeScript', 'Go', 'React', 'AI tools'];
  let x = 96;
  const chips = tags
    .map((t) => {
      const w = 28 + t.length * 15;
      const chip = `<rect x="${x}" y="452" width="${w}" height="52" rx="26" fill="#ffffff" fill-opacity=".14"/>
      <text x="${x + w / 2}" y="486" font-size="24" font-weight="600" text-anchor="middle" fill="#fff">${t}</text>`;
      x += w + 14;
      return chip;
    })
    .join('');
  return frame(['#312e81', '#4f46e5', '#0e7490'], '#a5b4fc', '#4f46e5', `
    <text x="96" y="300" font-size="92" font-weight="800" fill="#fff" letter-spacing="-2">Dinh Pham</text>
    <text x="96" y="372" font-size="40" font-weight="600" fill="#e0e7ff">Full-stack developer · Viet Nam</text>
    ${chips}
    <text x="96" y="566" font-size="26" font-weight="600" fill="#c7d2fe">phamkiendinh.github.io</text>`);
}

/** Breaks text into at most `max` lines of about `width` characters, with … if it doesn't fit. */
function wrap(text, width, max) {
  const lines = [''];
  for (const word of text.split(/\s+/)) {
    const line = lines.at(-1);
    if (line && line.length + 1 + word.length > width) lines.push(word);
    else lines[lines.length - 1] = line ? `${line} ${word}` : word;
  }
  if (lines.length <= max) return lines;
  return [...lines.slice(0, max - 1), `${lines[max - 1].replace(/[.,;:]$/, '')}…`];
}

function projectImage({ title, kind, summary, hue }) {
  const size = Math.min(88, Math.floor(1008 / (title.length * 0.56)));
  const hsl = (h, s, l) => `hsl(${(h + 360) % 360}, ${s}%, ${l}%)`;
  const lines = wrap(summary, 62, 3)
    .map((line, i) => `<text x="96" y="${392 + i * 44}" font-size="31" fill="#fff" fill-opacity=".92">${esc(line)}</text>`)
    .join('');
  return frame([hsl(hue, 70, 20), hsl(hue, 70, 27), hsl(hue - 22, 58, 24)], hsl(hue, 60, 45), hsl(hue, 70, 27), `
    <text x="96" y="236" font-size="25" font-weight="700" letter-spacing="2.5" fill="#fff" fill-opacity=".9">${esc(kind.toUpperCase())}</text>
    <text x="96" y="326" font-size="${size}" font-weight="800" fill="#fff" letter-spacing="-1.5">${esc(title)}</text>
    ${lines}
    <text x="96" y="566" font-size="26" font-weight="600" fill="#fff" fill-opacity=".85">Dinh Pham · phamkiendinh.github.io</text>`);
}

/** The front matter fields used here. They are all plain one-line values. */
async function readProjects() {
  const files = (await readdir(contentDir)).filter((f) => f.endsWith('.md'));
  return Promise.all(files.map(async (file) => {
    const frontMatter = (await readFile(new URL(file, contentDir), 'utf8')).match(/^---\r?\n([\s\S]*?)\r?\n---/)[1];
    const field = (name) => frontMatter.match(new RegExp(`^${name}:\\s*(.+?)\\s*$`, 'm'))?.[1];
    const project = { id: file.replace(/\.md$/, ''), draft: field('draft') === 'true', hue: Number(field('hue')) };
    for (const name of ['title', 'kind', 'summary']) {
      const value = field(name);
      if (!value || /^['">|]/.test(value)) throw new Error(`${file}: "${name}" must be a plain one-line value`);
      project[name] = value;
    }
    return project;
  }));
}

async function write(path, svg) {
  const image = sharp(Buffer.from(svg));
  const bytes = await (path.endsWith('.jpg')
    ? image.jpeg({ quality: 88, chromaSubsampling: '4:4:4', mozjpeg: true })
    : image.png({ compressionLevel: 9 })
  ).toBuffer();
  await writeFile(new URL(path, publicDir), bytes);
  console.log(`wrote public/${path} (${Math.round(bytes.length / 1024)} KB)`);
}

const projects = (await readProjects()).filter((p) => !p.draft);
const ogDir = new URL('og/', publicDir);
await mkdir(ogDir, { recursive: true });
// Images of projects that were removed, renamed or made drafts again must not stay public.
const wanted = new Set(projects.map((p) => `${p.id}.jpg`));
for (const file of await readdir(ogDir)) {
  if (file.endsWith('.jpg') && !wanted.has(file)) await rm(new URL(file, ogDir));
}

await write('og.png', siteImage());
for (const p of projects) await write(`og/${p.id}.jpg`, projectImage(p));
await write('apple-touch-icon.png', `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 64 64"><rect width="64" height="64" fill="#4f46e5"/><text x="32" y="42" font-family="${font}" font-size="28" font-weight="800" text-anchor="middle" fill="#fff">DP</text></svg>`);
