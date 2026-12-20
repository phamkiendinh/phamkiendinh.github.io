// Renders public/og.png (1200×630), the preview image shown when the site is shared.
// Run with `npm run og` after changing the text below, and commit the PNG.
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const out = fileURLToPath(new URL('../public/og.png', import.meta.url));
const font = "'Be Vietnam Pro', 'Segoe UI', Arial, sans-serif";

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

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#312e81"/><stop offset=".55" stop-color="#4f46e5"/><stop offset="1" stop-color="#0e7490"/>
    </linearGradient>
    <radialGradient id="glow" cx=".85" cy=".1" r=".6">
      <stop offset="0" stop-color="#a5b4fc" stop-opacity=".55"/><stop offset="1" stop-color="#a5b4fc" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <g font-family="${font}">
    <rect x="96" y="96" width="76" height="76" rx="20" fill="#fff"/>
    <text x="134" y="148" font-size="34" font-weight="800" text-anchor="middle" fill="#4f46e5">DP</text>
    <text x="96" y="300" font-size="92" font-weight="800" fill="#fff" letter-spacing="-2">Dinh Pham</text>
    <text x="96" y="372" font-size="40" font-weight="600" fill="#e0e7ff">Full-stack developer · Viet Nam</text>
    ${chips}
    <text x="96" y="566" font-size="26" font-weight="600" fill="#c7d2fe">phamkiendinh.github.io</text>
  </g>
</svg>`;

await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(out);
console.log(`wrote ${out}`);
