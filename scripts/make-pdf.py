"""Render the printable part of a download page to public/downloads/<slug>.pdf.
Usage: start `npx astro preview --port 4321` after a PREVIEW=1 build, then: python3 scripts/make-pdf.py <slug> [A4|Letter] [landscape]
The page must wrap the printable content in an element with the data-print attribute."""
import asyncio, sys
from playwright.async_api import async_playwright

async def main(slug, fmt='A4', landscape=False):
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page()
        await pg.goto(f'http://localhost:4321/tools/{slug}/', wait_until='networkidle')
        await pg.add_style_tag(content='body *{visibility:hidden!important}[data-print],[data-print] *{visibility:visible!important}'
                               '[data-print]{position:absolute;left:0;top:0;width:100%;margin:0!important}'
                               'header,footer{display:none!important}')
        await pg.emulate_media(media='print')
        await pg.pdf(path=f'public/downloads/{slug}.pdf', format=fmt, landscape=landscape, print_background=True,
                     margin={'top': '12mm', 'bottom': '12mm', 'left': '12mm', 'right': '12mm'})
        await b.close()
    print(f'public/downloads/{slug}.pdf written')

if __name__ == '__main__':
    a = sys.argv[1:]
    asyncio.run(main(a[0], a[1] if len(a) > 1 else 'A4', len(a) > 2 and a[2] == 'landscape'))
