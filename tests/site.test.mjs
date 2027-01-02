// Checks the built site in dist/ (run `npm test`, which builds first): what GitHub Pages will serve.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const contentDir = join(root, 'src', 'content', 'projects');
const SITE = 'https://phamkiendinh.github.io';

assert.ok(existsSync(join(dist, 'index.html')), 'dist/ is missing: run `npm test`, which builds first');

// Front matter fields this test needs, read without a YAML library (the schema itself is
// checked by `astro check` and the build).
const projects = readdirSync(contentDir).filter((f) => f.endsWith('.md')).map((f) => {
  const text = readFileSync(join(contentDir, f), 'utf8');
  const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)[1];
  const field = (k) => fm.match(new RegExp(`^${k}:\\s*(.+)$`, 'm'))?.[1].trim();
  return {
    id: f.replace(/\.md$/, ''),
    title: field('title'),
    order: Number(field('order')),
    draft: field('draft') === 'true',
    status: field('status'),
  };
});
const live = projects.filter((p) => !p.draft);
const drafts = projects.filter((p) => p.draft);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const files = walk(dist);
const pages = files.filter((f) => f.endsWith('.html'));
const html = (rel) => readFileSync(join(dist, rel), 'utf8');

test('every live project has a page, and drafts are never published', () => {
  assert.ok(live.length > 0);
  for (const p of live) assert.ok(existsSync(join(dist, 'projects', p.id, 'index.html')), `missing page for ${p.id}`);
  for (const p of drafts) {
    assert.ok(!existsSync(join(dist, 'projects', p.id)), `draft ${p.id} was published`);
    for (const page of pages) {
      assert.ok(!readFileSync(page, 'utf8').includes(`/projects/${p.id}/`), `${page} links to draft ${p.id}`);
    }
  }
});

test('the home page lists every live project, in order', () => {
  const home = html('index.html');
  const positions = [...live].sort((a, b) => a.order - b.order).map((p) => {
    const i = home.indexOf(`/projects/${p.id}/`);
    assert.ok(i >= 0, `home page does not link to ${p.id}`);
    return i;
  });
  assert.deepEqual(positions, [...positions].sort((a, b) => a - b), 'cards follow the `order` field');
});

test('project order values are unique', () => {
  const orders = projects.map((p) => p.order);
  assert.equal(new Set(orders).size, orders.length);
});

test('every page has a title, description, canonical URL and social tags', () => {
  for (const page of pages) {
    const h = readFileSync(page, 'utf8');
    const rel = page.slice(dist.length + 1).replace(/\\/g, '/');
    assert.match(h, /<html[^>]* lang="en"/, `${rel}: lang`);
    assert.match(h, /<title>[^<]{3,}<\/title>/, `${rel}: title`);
    assert.match(h, /<meta name="description" content="[^"]{20,}"/, `${rel}: description`);
    if (rel === '404.html') continue;
    const url = `${SITE}/${rel.replace(/index\.html$/, '')}`;
    assert.ok(h.includes(`<link rel="canonical" href="${url}"`), `${rel}: canonical should be ${url}`);
    assert.match(h, /<meta property="og:image" content="https:\/\/[^"]+"/, `${rel}: og:image`);
  }
});

test('each case study is titled after its project', () => {
  for (const p of live) {
    const h = html(join('projects', p.id, 'index.html'));
    assert.ok(h.includes(`<h1`) && h.includes(p.title), `${p.id}: no heading with "${p.title}"`);
  }
});

test('internal links and assets all resolve inside dist/', () => {
  const broken = [];
  for (const page of pages) {
    const h = readFileSync(page, 'utf8');
    for (const [, url] of h.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:|data:|#|\/\/)/.test(url)) continue;
      const path = url.split(/[?#]/)[0];
      const target = path.startsWith('/') ? join(dist, path) : join(dirname(page), path);
      const ok = existsSync(target) && (statSync(target).isFile() || existsSync(join(target, 'index.html')));
      if (!ok) broken.push(`${page.slice(dist.length + 1)} -> ${url}`);
    }
  }
  assert.deepEqual(broken, []);
});

test('every image has alt text', () => {
  for (const page of pages) {
    for (const [tag] of readFileSync(page, 'utf8').matchAll(/<img\b[^>]*>/g)) {
      assert.match(tag, /\balt="[^"]+"/, `${page.slice(dist.length + 1)}: ${tag.slice(0, 120)}`);
    }
  }
});

test('the sitemap lists exactly the published pages', () => {
  const xml = html('sitemap-0.xml');
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
  const expected = [`${SITE}/`, ...live.map((p) => `${SITE}/projects/${p.id}/`)].sort();
  assert.deepEqual(urls, expected);
  assert.match(html('robots.txt'), /Sitemap: https:\/\/phamkiendinh\.github\.io\/sitemap-index\.xml/);
});

test('nothing private ends up on the website', () => {
  const forbidden = [/start\.exe$/, /\.env$/, /\.md$/, /launcher[\\/]/];
  for (const f of files) {
    for (const re of forbidden) assert.doesNotMatch(f, re);
  }
  for (const page of pages) {
    const h = readFileSync(page, 'utf8');
    assert.doesNotMatch(h, /[A-Za-z]:\\\\?(Users|Work)\\|\/home\/\w+\//, `${page}: local path leaked`);
    assert.doesNotMatch(h, /@gmail\.com/, `${page}: personal email address`);
  }
});

test('the theme is applied before first paint and the 404 page exists', () => {
  const home = html('index.html');
  const head = home.slice(0, home.indexOf('</head>'));
  assert.match(head, /localStorage/, 'the inline theme script must run in <head>');
  assert.ok(existsSync(join(dist, '404.html')));
  assert.ok(existsSync(join(dist, '.nojekyll')) || existsSync(join(root, 'public', '.nojekyll')));
});

test('white text is readable on every project colour', () => {
  const contrast = (h, s, l) => {
    const a = s * Math.min(l, 1 - l);
    const [r, g, b] = [0, 8, 4].map((n) => {
      const k = (n + ((h + 360) % 360) / 30) % 12;
      const v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
  };
  for (const p of live) {
    const style = html(join('projects', p.id, 'index.html')).match(/case-hero"[^>]* style="([^"]+)"/)[1];
    const hue = Number(style.match(/--hue:\s*([\d.]+)/)[1]);
    const cap = Number(style.match(/--band-l:\s*([\d.]+)%/)?.[1] ?? 100) / 100;
    // The light theme's band, from global.css. 6.5 leaves room for the slightly see-through text and tags on it.
    for (const [h, s, l] of [[hue, 0.7, 0.42], [hue - 22, 0.58, 0.38]]) {
      const c = contrast(h, s, Math.min(l, cap));
      assert.ok(c >= 6.4, `${p.id}: contrast ${c.toFixed(1)}`);
    }
  }
});

test('built pages stay small', () => {
  for (const page of pages) {
    const size = statSync(page).size;
    assert.ok(size < 200_000, `${page.slice(dist.length + 1)} is ${size} bytes`);
  }
  const images = files.filter((f) => ['.png', '.jpg', '.jpeg', '.webp', '.avif'].includes(extname(f)));
  for (const img of images) {
    assert.ok(statSync(img).size < 1_500_000, `${img.slice(dist.length + 1)} is over 1.5 MB`);
  }
});

const imageSize = async (path) => {
  const { width, height } = await sharp(path).metadata();
  return [width, height];
};

test('each case study has its own share image, and drafts have none', async () => {
  for (const p of live) {
    const image = html(join('projects', p.id, 'index.html')).match(/property="og:image" content="([^"]+)"/)[1];
    assert.equal(image, `${SITE}/og/${p.id}.jpg`);
    const file = join(dist, 'og', `${p.id}.jpg`);
    assert.ok(existsSync(file), `no share image for ${p.id}: run \`npm run og\` and commit public/og/`);
    assert.deepEqual(await imageSize(file), [1200, 630]);
  }
  const published = readdirSync(join(dist, 'og')).sort();
  assert.deepEqual(published, live.map((p) => `${p.id}.jpg`).sort(), 'leftover images: run `npm run og`');
  assert.match(html('index.html'), /property="og:image" content="[^"]+\/og\.png"/);
  assert.deepEqual(await imageSize(join(dist, 'apple-touch-icon.png')), [180, 180]);
});

test('structured data and speculation rules are valid JSON', () => {
  for (const page of pages) {
    const h = readFileSync(page, 'utf8');
    const rel = page.slice(dist.length + 1);
    const rules = h.match(/<script type="speculationrules">(.*?)<\/script>/s);
    assert.ok(JSON.parse(rules[1]).prerender.length > 0, `${rel}: speculation rules`);
    for (const [, json] of h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) JSON.parse(json);
  }
  for (const p of live) {
    const json = html(join('projects', p.id, 'index.html')).match(/ld\+json">(.*?)<\/script>/s)[1];
    const crumbs = JSON.parse(json)['@graph'].find((x) => x['@type'] === 'BreadcrumbList').itemListElement;
    assert.equal(crumbs.at(-1).item, `${SITE}/projects/${p.id}/`);
  }
});

test('nothing is written after </html>', () => {
  for (const page of pages) {
    assert.match(readFileSync(page, 'utf8'), /<\/html>\s*$/, page.slice(dist.length + 1));
  }
});

test('the first paint waits for no other file, and has a fallback for every font weight', () => {
  for (const page of pages) {
    const h = readFileSync(page, 'utf8');
    const rel = page.slice(dist.length + 1);
    assert.doesNotMatch(h, /<link[^>]+rel="stylesheet"/, `${rel}: styles should be inline`);
    assert.doesNotMatch(h, /<script[^>]+src=/, `${rel}: scripts should be inline`);
    const weights = (family) => new Set([...h.matchAll(/@font-face\s*\{([^}]*)\}/g)]
      .filter(([, face]) => face.includes(family))
      .map(([, face]) => face.match(/font-weight:\s*(\w+)/)[1]));
    assert.ok(weights('Be Vietnam Pro').size > 0, `${rel}: no web font`);
    assert.deepEqual([...weights('BVP Fallback')].sort(), [...weights('Be Vietnam Pro')].sort(), rel);
  }
});

test('every screenshot links to its full size', () => {
  for (const p of live) {
    const h = html(join('projects', p.id, 'index.html'));
    const images = [...h.matchAll(/<img\b/g)].length;
    const links = [...h.matchAll(/<a class="shot" href="(\/_astro\/[^"]+)"/g)];
    assert.equal(links.length, images, `${p.id}: ${images} screenshots, ${links.length} links`);
  }
});

test('a page shown again with Back, or prerendered, takes the theme chosen since then', () => {
  const script = [...html('index.html').matchAll(/<script type="module">(.*?)<\/script>/gs)]
    .map(([, code]) => code).find((code) => code.includes('.theme-toggle'));
  const store = new Map();
  const handlers = {};
  const on = (name, fn) => { handlers[name] = fn; };
  const root = { dataset: {} };
  const button = { dataset: {}, setAttribute() {}, addEventListener() {} };
  const document = { documentElement: root, querySelector: () => button, querySelectorAll: () => [], addEventListener: on };
  const localStorage = { getItem: (k) => store.get(k) ?? null };
  runInNewContext(script, { document, localStorage, window: { addEventListener: on }, addEventListener: on });
  assert.equal(button.dataset.mode, 'system');

  store.set('theme', 'dark');
  handlers.pageshow({ persisted: true });
  assert.deepEqual([root.dataset.theme, button.dataset.mode], ['dark', 'dark']);
  store.delete('theme');
  handlers.prerenderingchange();
  assert.deepEqual([root.dataset.theme, button.dataset.mode], [undefined, 'system']);
});

test('blocks that fade in on scroll are hidden on screens only, never in print', () => {
  for (const page of pages) {
    const before = readFileSync(page, 'utf8').split(/\.js \.reveal\s*\{/)[0];
    assert.match(before.slice(before.lastIndexOf('@media')), /^@media screen and /, page.slice(dist.length + 1));
  }
});

test('on a phone, the first column of a table may wrap, so the next one stays in view', () => {
  const css = readFileSync(join(root, 'src', 'styles', 'global.css'), 'utf8');
  const phone = css.match(/@media \(max-width: 560px\) \{([\s\S]*?)\n\}/)[1];
  assert.match(phone, /\.prose td:first-child \{ white-space: normal; \}/);
  // A long name in code has no spaces, so it needs marks where it may break.
  for (const page of pages) {
    for (const [, name] of readFileSync(page, 'utf8').matchAll(/<tr>\s*<td[^>]*><code>(.*?)<\/code>/g)) {
      for (const part of name.split('<wbr>')) assert.ok(part.length <= 12, `${page.slice(dist.length + 1)}: ${name}`);
    }
  }
});
