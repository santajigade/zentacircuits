import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// One file per topic: src/content/articles/<category>/<subcategory>/<slug>.mdx
const articles = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/articles' }),
  schema: z.object({
    title: z.string().max(70),
    seoTitle: z.string().max(65).optional(),
    description: z.string().max(160),
    focusKeyword: z.string(),
    category: z.string(),
    subcategory: z.string(),
    level: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Beginner'),
    author: z.string().default('santaji-gadepatil'),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    readMinutes: z.number().int().positive(),
    shortAnswer: z.string().max(420),
    featured: z.object({ kicker: z.string(), line1: z.string(), line2: z.string().default(''), art: z.string().default('generic') }),
    image: z.object({ alt: z.string() }),
    prerequisites: z.array(z.object({ name: z.string(), href: z.string() })).default([]),
    learn: z.array(z.string()).default([]),
    simulator: z.string().optional(),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    interview: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    // YouTube walkthrough of the article's simulator, shown just before the FAQ (from 17 Dec 2026).
    video: z.object({ id: z.string(), title: z.string(), description: z.string(), uploadDate: z.coerce.date(), duration: z.string(), thumb: z.string() }).optional(),
    references: z.array(z.object({ text: z.string(), url: z.string().url().optional() })).min(3),
    prev: z.object({ name: z.string(), href: z.string() }).optional(),
    next: z.object({ name: z.string(), href: z.string() }).optional(),
    // From 10 Dec 2026 (owner's content quality rules): the article's shape and how it ends, rotated by the content check.
    shape: z.enum(['explainer', 'deep-analysis', 'q-and-a', 'timeline', 'comparison', 'data-led', 'story']).optional(),
    ending: z.enum(['advice', 'decision-table', 'faq', 'outlook', 'checklist']).optional(),
    draft: z.boolean().default(false),
  }),
});

// Design walkthroughs: src/content/designs/<group>/<slug>.mdx, URL /designs/<slug>/ (docs/DESIGNS-GUIDE.md).
const designs = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/designs' }),
  schema: z.object({
    title: z.string().max(90),
    seoTitle: z.string().max(65).optional(),
    description: z.string().min(110).max(160),
    focusKeyword: z.string(),
    group: z.enum(['power-supplies', 'protection', 'motors-and-loads', 'sensors-and-signals']),
    menuSub: z.string().max(40),
    lead: z.string(),
    level: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Intermediate'),
    author: z.string().default('santaji-gadepatil'),
    pubDate: z.coerce.date(),
    partsChecked: z.coerce.date(),
    parts: z.number().int().positive(),
    featured: z.object({ line1: z.string(), line2: z.string(), icon: z.string() }),
    imageAlt: z.string(),
    spec: z.array(z.object({ k: z.string(), v: z.string() })).min(3),
    files: z.array(z.object({ label: z.string(), sub: z.string(), href: z.string(), fmt: z.string() })).min(1),
    references: z.array(z.object({ text: z.string(), url: z.string().url().optional() })).min(3),
    related: z.array(z.string()).default([]),
    engine: z.string(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { articles, designs };
