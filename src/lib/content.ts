import { getCollection, type CollectionEntry } from 'astro:content';
import { IS_PREVIEW } from '../data/site';

export type Article = CollectionEntry<'articles'>;

// Live = not a draft and pubDate reached (scheduled publishing). Preview builds show everything.
export const liveArticles = async () =>
  (await getCollection('articles', (a) => IS_PREVIEW || (!a.data.draft && a.data.pubDate <= new Date())))
    .sort((a, b) => +b.data.pubDate - +a.data.pubDate);

export const slugOf = (a: Article) => a.id.split('/').pop()!;
// Short URLs: /<category>/<slug>/. The subcategory lives in breadcrumbs and hubs, not in the URL.
export const articleUrl = (a: Article) => `/${a.data.category}/${slugOf(a)}/`;
export const featuredSrc = (a: Article) => `/images/featured/${slugOf(a)}.webp`;

export type Design = CollectionEntry<'designs'>;
// Designs go live the same way: not a draft and pubDate reached. Preview builds show everything.
export const liveDesigns = async () =>
  (await getCollection('designs', (d) => IS_PREVIEW || (!d.data.draft && d.data.pubDate <= new Date())))
    .sort((a, b) => +b.data.pubDate - +a.data.pubDate);
export const designSlug = (d: Design) => d.id.split('/').pop()!;
export const designUrl = (d: Design) => `/designs/${designSlug(d)}/`;
export const designImg = (d: Design) => `/images/designs/${designSlug(d)}.png`;
