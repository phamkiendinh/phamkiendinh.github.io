import { getCollection, type CollectionEntry } from 'astro:content';

export type Project = CollectionEntry<'projects'>;

/** Projects in home-page order. Drafts appear in `npm run dev` only. */
export async function getProjects(): Promise<Project[]> {
  const all = await getCollection('projects', ({ data }) => import.meta.env.DEV || !data.draft);
  return all.sort((a, b) => a.data.order - b.data.order);
}

/** Contrast of white text on an hsl colour (WCAG). */
function whiteOn(hue: number, saturation: number, lightness: number): number {
  const a = (saturation / 100) * Math.min(lightness / 100, 1 - lightness / 100);
  const channel = (n: number) => {
    const k = (n + (((hue % 360) + 360) % 360) / 30) % 12;
    const v = lightness / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 1.05 / (0.2126 * channel(0) + 0.7152 * channel(8) + 0.0722 * channel(4) + 0.05);
}

/**
 * Inline style with a project's colour. At the same lightness a green or yellow band is much brighter
 * than a blue one, so `--band-l` caps the lightness (see --band in global.css) where white text on it
 * would be hard to read.
 */
export function bandStyle(hue: number): string {
  let l = 42;
  while (l > 15 && Math.min(whiteOn(hue, 70, l), whiteOn(hue - 22, 58, l)) < 6.5) l -= 0.5;
  return `--hue: ${hue}; --band-l: ${l}%`;
}

/** Languages across the given projects, most used first, for the filter buttons. */
export function languagesOf(projects: Project[]): string[] {
  const counts = new Map<string, number>();
  for (const p of projects) for (const lang of p.data.languages) counts.set(lang, (counts.get(lang) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([lang]) => lang);
}
