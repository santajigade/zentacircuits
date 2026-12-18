// Site wide settings. Only true information here.
export const IS_PREVIEW = process.env.PREVIEW === '1';
const LAUNCHED = true; // launched 2026-11-27: robots.txt, sitemap and indexing open

export const SITE = {
  name: 'ZentaCircuits',
  url: IS_PREVIEW ? 'https://preview.zentacircuits.com' : 'https://zentacircuits.com',
  tagline: 'Learn electronics. Run the circuit. See it work.',
  description: 'Free electronics lessons with worked examples and a live simulator on every topic, for students, hobbyists and young engineers.',
  email: 'contact@zentacircuits.com',
  launched: LAUNCHED && !IS_PREVIEW,
  categoryMinItems: 3, // a category hub is indexable from this many live articles
  ga4: IS_PREVIEW ? '' : 'G-TVXCKNHN81', // Google Analytics 4 measurement ID (live site only)
  adsenseClient: IS_PREVIEW ? '' : 'ca-pub-3931314195561246', // AdSense site script in <head> (verification and Auto ads)
  adSlots: false, // turn on in-article ad units once AdSense is approved and slot IDs exist
  showAdPlaceholders: false,
  newsletterAction: '', // MailerLite or Brevo form URL; signup boxes hide while empty
};

export type Author = { slug: string; name: string; title: string; role: string; bio: string; linkedin: string; initials: string; photo: string; topics: string[] };

export const AUTHORS: Record<string, Author> = {
  'santaji-gadepatil': {
    slug: 'santaji-gadepatil',
    name: 'Santaji Gadepatil',
    title: 'Founder of ZentaCircuits',
    role: 'B.E. Electronics and Telecommunication',
    bio: 'Santaji is an electronics and telecommunication engineer who works with industrial process instrumentation. He writes about circuits, power electronics, sensors and industrial electronics.',
    photo: '/images/authors/santaji-gadepatil.webp',
    topics: ['Electronics', 'Power Electronics', 'Instrumentation', 'Industrial Automation'],
    linkedin: 'https://www.linkedin.com/in/santaji-gadepatil6680/',
    initials: 'SG',
  },
};

// Outbound links are allowed only to these sites, and only as text links inside the article body.
export const ALLOWED_OUTBOUND = ['zentacalculator.com', 'zentaengineering.com', 'instrumentationblog.in', 'kleevme.ae', 'kleevusa.com'];
