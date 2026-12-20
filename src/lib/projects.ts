import { getCollection, type CollectionEntry } from 'astro:content';

export type Project = CollectionEntry<'projects'>;

/** Projects in home-page order. Drafts appear in `npm run dev` only. */
export async function getProjects(): Promise<Project[]> {
  const all = await getCollection('projects', ({ data }) => import.meta.env.DEV || !data.draft);
  return all.sort((a, b) => a.data.order - b.data.order);
}

/** Languages across the given projects, most used first, for the filter buttons. */
export function languagesOf(projects: Project[]): string[] {
  const counts = new Map<string, number>();
  for (const p of projects) for (const lang of p.data.languages) counts.set(lang, (counts.get(lang) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([lang]) => lang);
}
