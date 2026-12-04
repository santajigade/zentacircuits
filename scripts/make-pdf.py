"""Render the printable part of a download page to public/downloads/<slug>.pdf.
Usage: start `npx astro preview --port 4321` after a PREVIEW=1 build, then: python3 scripts/make-pdf.py <slug> [A4|Letter] [landscape]
Set PORT=<n> to use a preview server on another port.
The page must wrap the printable content in an element with the data-print attribute. Every PDF page gets the footer
"ZentaCircuits.com · Free to print and share" with the page number."""
import asyncio, os, sys
from playwright.async_api import async_playwright

FOOT = ('<div style="width:100%;font:8px Open Sans,Arial,sans-serif;color:#64748B;padding:0 12mm;display:flex;justify-content:space-between">'
        '<span>ZentaCircuits.com · Free to print and share</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>')

async def main(slug, fmt='A4', landscape=False):
    port = os.environ.get('PORT', '4321')
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page()
        await pg.goto(f'http://localhost:{port}/tools/{slug}/', wait_until='networkidle')
        # Keep only the printable element in the document, so no hidden page content adds blank pages.
        n = await pg.evaluate("""() => { const el = document.querySelector('[data-print]'); if (!el) return 0;
            document.body.replaceChildren(el); document.body.style.margin = '0'; document.body.style.background = '#fff'; return 1; }""")
        if not n:
            sys.exit(f'No [data-print] element on /tools/{slug}/')
        await pg.add_style_tag(content='[data-print]{margin:0!important}')
        await pg.emulate_media(media='print')
        await pg.pdf(path=f'public/downloads/{slug}.pdf', format=fmt, landscape=landscape, print_background=True,
                     display_header_footer=True, header_template='<span></span>', footer_template=FOOT,
                     margin={'top': '12mm', 'bottom': '16mm', 'left': '12mm', 'right': '12mm'})
        await b.close()
    print(f'public/downloads/{slug}.pdf written')

if __name__ == '__main__':
    a = sys.argv[1:]
    asyncio.run(main(a[0], a[1] if len(a) > 1 else 'A4', len(a) > 2 and a[2] == 'landscape'))
