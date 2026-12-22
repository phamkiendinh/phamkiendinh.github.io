// Checks the built site in dist/ (run `npm test`, which builds first): what GitHub Pages will serve.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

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
