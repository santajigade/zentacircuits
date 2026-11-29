import { SITE } from '../data/site';
export const GET = () =>
  new Response(
    SITE.launched ? `User-agent: *\nAllow: /\nDisallow: /search/\nDisallow: /api/\nDisallow: /pagefind/\n\nSitemap: ${SITE.url}/sitemap.xml\n` : `User-agent: *\nDisallow: /\n`,
    { headers: { 'Content-Type': 'text/plain' } },
  );
