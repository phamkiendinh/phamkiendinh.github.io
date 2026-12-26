import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      kind: z.string(),
      summary: z.string(),
      /** Colour of the card band, 0–360. */
      hue: z.number().min(0).max(360),
      /** Position on the home page, lowest first. */
      order: z.number(),
      status: z.enum(['complete', 'in-progress']).default('complete'),
      /** Main languages, used by the filter on the home page. */
      languages: z.array(z.string()).min(1),
      stack: z.array(z.string()),
      highlights: z.array(z.object({ title: z.string(), text: z.string() })),
      cover: z.object({ src: image(), alt: z.string() }).optional(),
      gallery: z
        .array(z.object({ src: image(), alt: z.string(), caption: z.string().optional() }))
        .default([]),
      /** Drafts show in `npm run dev` only, never on the live site. */
      draft: z.boolean().default(false),
    }),
});

export const collections = { projects };
