// Builds the 1200 x 675 featured image (WebP) for every article from its frontmatter:
// category colour, kicker, two title lines and a small circuit illustration.
// Text is converted to outlines with opentype.js, so the image looks the same on any machine.
import { readFileSync, readdirSync, statSync, mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import opentype from 'opentype.js';
import sharp from 'sharp';

const root = new URL('..', import.meta.url).pathname;
const fontDir = join(root, 'scripts/fonts');
const load = (w) => { const b = readFileSync(join(fontDir, `OpenSans-${w}.ttf`)); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const F = { bold: load('Bold'), semi: load('SemiBold'), med: load('Medium') };

const cats = readFileSync(join(root, 'src/data/categories.ts'), 'utf8');
const colorOf = (slug) => (cats.match(new RegExp(`slug: '${slug}', name: '([^']+)', short: '[^']+', color: '(#[0-9A-Fa-f]{6})'`)) || [])[2] || '#E11D48';
const nameOf = (slug) => (cats.match(new RegExp(`slug: '${slug}', name: '([^']+)'`)) || [])[1] || slug;

const text = (font, str, size, x, y, fill, maxW) => {
  let s = size;
  while (maxW && font.getAdvanceWidth(str, s) > maxW && s > 20) s -= 2;
  return `<path d="${font.getPath(str, x, y, s).toPathData(2)}" fill="${fill}"/>`;
};

const ART = {
  flipflop: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><rect x="840" y="150" width="160" height="200" rx="8"/><path d="M740 200H840M740 300H840M1000 200H1100M1000 300H1100M840 286L858 300L840 314"/><circle cx="1012" cy="300" r="0"/></g>
<path d="M740 460H790V400H860V460H930V400H1000V460H1070V400H1110" fill="none" stroke="#34D399" stroke-width="4"/>
<path d="M740 520H800V480H1010V520H1110" fill="none" stroke="#FBBF24" stroke-width="4"/>`,
  srlatch: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M740 190H822M940 210H1100M740 330H822M940 310H1100"/><path d="M810 170Q880 170 920 210Q880 250 810 250Q838 210 810 170Z"/><circle cx="929" cy="210" r="9"/><path d="M810 270Q880 270 920 310Q880 350 810 350Q838 310 810 270Z"/><circle cx="929" cy="310" r="9"/><path d="M1000 210L790 290H822M1000 310L790 230H822"/></g>`,
  dff: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><rect x="860" y="150" width="150" height="190" rx="8"/><path d="M740 195H860M740 295H860M1010 195H1100M1010 295H1100M860 281L878 295L860 309"/></g>
<path d="M740 470H800V410H860V470H920V410H980V470H1040V410H1100" fill="none" stroke="#34D399" stroke-width="4"/>
<path d="M740 530H830V490H950V530H1100" fill="none" stroke="#FBBF24" stroke-width="4"/>`,
  counter: `<g transform="translate(0 100)"><g fill="none" stroke="#FFFFFF" stroke-width="4"><rect x="740" y="140" width="70" height="56" rx="6"/><rect x="836" y="140" width="70" height="56" rx="6"/><rect x="932" y="140" width="70" height="56" rx="6"/><rect x="1028" y="140" width="70" height="56" rx="6"/><path d="M810 182H820V205H828V182H836M906 182H916V205H924V182H932M1002 182H1012V205H1020V182H1028"/></g><path d="M740 245H762.5V220H785V245H807.5V220H830V245H852.5V220H875V245H897.5V220H920V245H942.5V220H965V245H987.5V220H1010V245H1032.5V220H1055V245H1077.5V220H1100" fill="none" stroke="#FBBF24" stroke-width="3"/><path d="M740 280H785V255H830V280H875V255H920V280H965V255H1010V280H1055V255H1100" fill="none" stroke="#F472B6" stroke-width="3"/><path d="M740 315H830V290H920V315H1010V290H1100" fill="none" stroke="#22D3EE" stroke-width="3"/><path d="M740 350H920V325H1100" fill="none" stroke="#A78BFA" stroke-width="3"/></g>`,
  shiftreg: `<g transform="translate(0 100)"><g fill="none" stroke="#FFFFFF" stroke-width="4"><rect x="770" y="150" width="60" height="80" rx="6"/><rect x="850" y="150" width="60" height="80" rx="6"/><rect x="930" y="150" width="60" height="80" rx="6"/><rect x="1010" y="150" width="60" height="80" rx="6"/><path d="M730 180H770M830 180H850M910 180H930M990 180H1010M1070 180H1110M730 262H1040M790 262V230M870 262V230M950 262V230M1030 262V230"/></g>
<g fill="#FBBF24"><circle cx="800" cy="200" r="9"/><circle cx="960" cy="200" r="9"/><circle cx="1040" cy="200" r="9"/></g>
<path d="M730 350H770V300H810V350H850V300H890V350H930V300H970V350H1010V300H1050V350H1100" fill="none" stroke="#34D399" stroke-width="4"/></g>`,
  buck: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M730 190H790M840 190H880M980 190H1080V215M1080 255V290H730V255M730 215V190M880 190V215M880 255V290M1030 190V215M1030 255V290"/><rect x="790" y="176" width="50" height="28" rx="4"/><path d="M880 190h14q8-15 16 0q8-15 16 0q8-15 16 0q8-15 16 0h6"/><path d="M868 255l12-22 12 22zM868 233h24"/><path d="M1014 217h32M1014 229h32"/><rect x="1068" y="215" width="24" height="40" rx="3"/><path d="M718 217h24M723 229h14"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 360H1110M720 430H1110M720 500H1110M817 330V540M915 330V540M1012 330V540"/></g>
<path d="M720 350L720 335L817 335L817 375L915 375L915 335L1012 335L1012 375L1110 375" fill="none" stroke="#A78BFA" stroke-width="4"/>
<path d="M720 470L817 410L915 470L1012 410L1110 470" fill="none" stroke="#22D3EE" stroke-width="5"/>
<path d="M720 520C760 540 790 540 817 525S880 495 915 505S980 540 1012 530S1080 498 1110 510" fill="none" stroke="#F472B6" stroke-width="4"/>`,
  boost: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M730 190H760M860 190H930M960 190H1080V215M1080 255V290H730V255M730 215V190M915 190V215M915 255V290M1030 190V215M1030 255V290"/><path d="M760 190h14q8-15 16 0q8-15 16 0q8-15 16 0q8-15 16 0h22"/><path d="M930 178v24l20-12z"/><path d="M950 176v28"/><rect x="903" y="215" width="24" height="40" rx="3"/><path d="M1014 217h32M1014 229h32"/><rect x="1068" y="215" width="24" height="40" rx="3"/><path d="M718 217h24M723 229h14"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 360H1110M720 430H1110M720 500H1110M817 330V540M915 330V540M1012 330V540"/></g>
<path d="M720 375L720 335L817 335L817 375L915 375L915 335L1012 335L1012 375L1110 375" fill="none" stroke="#A78BFA" stroke-width="4"/>
<path d="M720 470L817 410L915 470L1012 410L1110 470" fill="none" stroke="#22D3EE" stroke-width="5"/>
<path d="M720 505L817 535L915 505L1012 535L1110 505" fill="none" stroke="#F472B6" stroke-width="4"/>`,
  buckboost: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M730 190H780M840 190H930M960 190H1080V215M1080 255V290H730V255M730 215V190M880 190V215M880 295V290M1030 190V215M1030 255V290"/><rect x="780" y="176" width="60" height="28" rx="4"/><path d="M880 215q20 10 0 20q20 10 0 20q20 10 0 20q20 10 0 20"/><path d="M960 178v24l-20-12z" fill="#FFFFFF"/><path d="M938 176v28"/><path d="M1014 217h32M1014 229h32"/><rect x="1068" y="215" width="24" height="40" rx="3"/><path d="M718 217h24M723 229h14"/><path d="M1100 175h20" stroke="#F472B6"/></g>`,
  flyback: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M730 215V170H850V172M850 248V256M850 284V290H730V255"/><path d="M718 217h24M723 229h14"/><path d="M850 172q-15 9.5 0 19q-15 9.5 0 19q-15 9.5 0 19q-15 9.5 0 19"/><path d="M850 284L836 262"/><path d="M875 165V255M885 165V255"/><path d="M910 172q15 9.5 0 19q15 9.5 0 19q15 9.5 0 19q15 9.5 0 19"/><path d="M910 172V170H960M980 170H1080V215M1080 255V290H910V248M1030 170V215M1030 229V290"/><path d="M960 158v24l20-12z"/><path d="M980 156v28"/><path d="M1014 217h32M1014 229h32"/><rect x="1068" y="215" width="24" height="40" rx="3"/></g>
<g fill="#FFFFFF"><circle cx="834" cy="172" r="5"/><circle cx="926" cy="248" r="5"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 360H1110M720 430H1110M720 500H1110M817 330V540M915 330V540M1012 330V540"/></g>
<path d="M720 400H817V350L822 335L828 352L833 345V350H915V400H1012V350L1017 335L1023 352L1028 345V350H1110" fill="none" stroke="#A78BFA" stroke-width="4"/>
<path d="M720 470L817 430L915 470L1012 430L1110 470" fill="none" stroke="#22D3EE" stroke-width="5"/>
<path d="M720 530H817V480L915 520V530H1012V480L1110 520" fill="none" stroke="#FBBF24" stroke-width="4"/>`,
  rectifier: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M840 230L915 160L990 230L915 300Z"/><path d="M760 160H915M760 300H915M990 230H1080M840 230H800V320H1080"/></g>
<g fill="#FFFFFF"><path d="M868 188l18-8-8 18z"/><path d="M944 180l18 8-18 8z" transform="rotate(45 953 188)"/><path d="M868 272l18 8-8-18z"/><path d="M944 280l18-8-18-8z" transform="rotate(-45 953 272)"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 420H1110M720 520H1110M817 360V540M915 360V540M1012 360V540"/></g>
<path d="M720 470C744 390 768 390 793 470S841 550 866 470S914 390 939 470S987 550 1012 470S1060 390 1085 470L1110 500" fill="none" stroke="#A78BFA" stroke-width="3" stroke-opacity="0.6"/>
<path d="M720 470C744 390 768 390 793 470C817 390 841 390 866 470C890 390 914 390 939 470C963 390 987 390 1012 470C1036 390 1060 390 1085 470" fill="none" stroke="#F472B6" stroke-width="5"/>
<path d="M720 400L793 412L800 398L866 410L873 398L939 410L946 398L1012 410L1019 398L1085 410" fill="none" stroke="#34D399" stroke-width="4"/>`,
  zener: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M915 150V200M915 260V300"/><path d="M895 200h40l-20 32z" fill="#FFFFFF"/><path d="M887 240l8-8h40l8-8"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 380H1110M720 460H1110M720 540H1110M817 340V550M915 340V550M1012 340V550"/></g>
<path d="M720 420C760 370 800 370 840 420S920 470 960 420S1040 370 1110 420" fill="none" stroke="#F472B6" stroke-width="4"/>
<path d="M720 500H1110" fill="none" stroke="#34D399" stroke-width="6"/>`,
  rc: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M740 190H830M910 190H1000V215M1000 245V290H740V190"/><rect x="830" y="176" width="80" height="28" rx="4"/><path d="M975 215h50M975 245h50"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 380H1110M720 460H1110M720 540H1110M817 340V550M915 340V550M1012 340V550"/></g>
<path d="M720 540C760 420 800 390 860 375S980 362 1110 360" fill="none" stroke="#F472B6" stroke-width="5"/>
<path d="M720 360C760 480 800 510 860 525S980 538 1110 540" fill="none" stroke="#34D399" stroke-width="4"/>`,
  rlc: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M730 190H770M830 190H860M940 190H1040V215M1040 245V290H730V190"/><rect x="770" y="178" width="60" height="24" rx="4"/><path d="M860 190q10-22 20 0q10-22 20 0q10-22 20 0q10-22 20 0"/><path d="M1015 215h50M1015 245h50"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 380H1110M720 460H1110M720 540H1110M817 340V550M915 340V550M1012 340V550"/></g>
<path d="M720 540C740 330 760 330 780 450S820 560 840 470S880 420 900 465S940 490 960 462S1010 455 1110 460" fill="none" stroke="#F472B6" stroke-width="5"/>`,
  multiplexer: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M860 140L980 180V300L860 340Z"/><path d="M740 170H860M740 215H860M740 265H860M740 310H860M980 240H1100M900 330V400M940 315V400"/></g><text x="745" y="160" font-family="Open Sans, DejaVu Sans, sans-serif" font-size="22" fill="#FBBF24">I0</text><text x="745" y="355" font-family="Open Sans, DejaVu Sans, sans-serif" font-size="22" fill="#FBBF24">I3</text><text x="1040" y="228" font-family="Open Sans, DejaVu Sans, sans-serif" font-size="26" fill="#FBBF24">Y</text><text x="882" y="430" font-family="Open Sans, DejaVu Sans, sans-serif" font-size="22" fill="#F472B6">S1 S0</text>`,
  logic: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M740 175H800M740 215H800M870 195H930"/><path d="M800 165H835A30 30 0 0 1 835 225H800Z"/><path d="M930 175H950M930 215H950"/><path d="M950 165H985A30 30 0 0 1 985 225H950Z"/><circle cx="1021" cy="195" r="6"/><path d="M1027 195H1080"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 330V550M817 330V550M915 330V550M1012 330V550M1110 330V550"/></g>
<path d="M720 380H817V340H915V380H1012V340H1110" fill="none" stroke="#A78BFA" stroke-width="4"/>
<path d="M720 450H768V410H817V450H866V410H915V450H963V410H1012V450H1060V410H1110" fill="none" stroke="#A78BFA" stroke-width="4"/>
<path d="M720 520H866V480H915V520H1060V480H1110" fill="none" stroke="#FBBF24" stroke-width="5"/>`,
  nand: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M745 170H810M745 230H810M915 200H990"/><path d="M810 150H860A50 50 0 0 1 860 250H810Z"/><circle cx="920" cy="200" r="9"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 330V550M817 330V550M915 330V550M1012 330V550M1110 330V550"/></g>
<path d="M720 380H817V340H915V380H1012V340H1110" fill="none" stroke="#A78BFA" stroke-width="4"/>
<path d="M720 450H768V410H817V450H866V410H915V450H963V410H1012V450H1060V410H1110" fill="none" stroke="#A78BFA" stroke-width="4"/>
<path d="M720 480H866V520H915V480H1060V520H1110" fill="none" stroke="#FBBF24" stroke-width="5"/>`,
  rl: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M740 190H830M910 190H1000V205M1000 275V290H740V190"/><rect x="830" y="176" width="80" height="28" rx="4"/><path d="M1000 205q20 9 0 17q20 9 0 17q20 9 0 17q20 9 0 19"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 380H1110M720 460H1110M720 540H1110M817 340V550M915 340V550M1012 340V550"/></g>
<path d="M720 540C760 420 800 390 860 375S980 362 1110 360" fill="none" stroke="#22D3EE" stroke-width="5"/>
<path d="M720 360C760 480 800 510 860 525S980 538 1110 540" fill="none" stroke="#FBBF24" stroke-width="4"/>`,
  smoothing: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M740 180H1060M740 300H1060M900 180V228M900 252V300"/><path d="M870 228H930" stroke-width="5"/><path d="M870 252Q900 242 930 252" stroke-width="5"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 380H1110M720 460H1110M720 540H1110M817 340V550M915 340V550M1012 340V550"/></g>
<path d="M720 540C740 380 760 380 780 540C800 380 820 380 840 540C860 380 880 380 900 540" fill="none" stroke="#A78BFA" stroke-width="3" stroke-opacity="0.7"/>
<path d="M720 400L760 395L775 380L840 392L855 378L920 390L935 377L1000 389L1015 376L1080 388L1110 384" fill="none" stroke="#F472B6" stroke-width="5"/>`,
  xor: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M745 170H822M745 230H822M940 200H1000"/><path d="M810 150Q880 150 940 200Q880 250 810 250Q838 200 810 150Z"/><path d="M790 150Q818 200 790 250"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 330V550M817 330V550M915 330V550M1012 330V550M1110 330V550"/></g>
<path d="M720 380H817V340H915V380H1012V340H1110" fill="none" stroke="#A78BFA" stroke-width="4"/>
<path d="M720 450H768V410H817V450H866V410H915V450H963V410H1012V450H1060V410H1110" fill="none" stroke="#A78BFA" stroke-width="4"/>
<path d="M720 520H768V480H866V520H963V480H1060V520H1110" fill="none" stroke="#FBBF24" stroke-width="5"/>`,
  halfadder: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M745 170H822M745 230H822M940 200H1000M745 310H810M745 370H810M915 340H1000M775 170V310M790 230V370"/><path d="M810 150Q880 150 940 200Q880 250 810 250Q838 200 810 150Z"/><path d="M790 150Q818 200 790 250"/><path d="M810 290H865A50 50 0 0 1 865 390H810Z"/></g><text x="1015" y="210" font-family="Open Sans, DejaVu Sans, sans-serif" font-size="30" fill="#FBBF24">S</text><text x="1015" y="350" font-family="Open Sans, DejaVu Sans, sans-serif" font-size="30" fill="#FBBF24">C</text>`,
  fulladder: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><rect x="760" y="150" width="120" height="120" rx="10"/><rect x="930" y="150" width="120" height="120" rx="10"/><path d="M720 185H760M720 235H760M880 185H930M720 300H900V235H930M1050 185H1110M880 250V360H960M1050 250V400H960"/><path d="M950 340Q1000 340 1030 380Q1000 420 950 420Q966 380 950 340Z"/><path d="M1030 380H1110"/></g><text x="790" y="218" font-family="Open Sans, DejaVu Sans, sans-serif" font-size="26" fill="#FBBF24">HA</text><text x="960" y="218" font-family="Open Sans, DejaVu Sans, sans-serif" font-size="26" fill="#FBBF24">HA</text>`,
  andgate: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M745 170H810M745 230H810M915 200H990"/><path d="M810 150H865A50 50 0 0 1 865 250H810Z"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 330V550M817 330V550M915 330V550M1012 330V550M1110 330V550"/></g>
<path d="M720 380H817V340H915V380H1012V340H1110" fill="none" stroke="#A78BFA" stroke-width="4"/>
<path d="M720 450H768V410H817V450H866V410H915V450H963V410H1012V450H1060V410H1110" fill="none" stroke="#A78BFA" stroke-width="4"/>
<path d="M720 520H866V480H915V520H1060V480H1110" fill="none" stroke="#FBBF24" stroke-width="5"/>`,
  orgate: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M745 170H822M745 230H822M930 200H990"/><path d="M810 150Q880 150 930 200Q880 250 810 250Q838 200 810 150Z"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 330V550M817 330V550M915 330V550M1012 330V550M1110 330V550"/></g>
<path d="M720 380H817V340H915V380H1012V340H1110" fill="none" stroke="#A78BFA" stroke-width="4"/>
<path d="M720 450H768V410H817V450H866V410H915V450H963V410H1012V450H1060V410H1110" fill="none" stroke="#A78BFA" stroke-width="4"/>
<path d="M720 520H768V480H915V520H963V480H1110" fill="none" stroke="#FBBF24" stroke-width="5"/>`,
  norgate: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M745 170H822M745 230H822M948 200H1000"/><path d="M810 150Q880 150 930 200Q880 250 810 250Q838 200 810 150Z"/><circle cx="939" cy="200" r="9"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 330V550M817 330V550M915 330V550M1012 330V550M1110 330V550"/></g>
<path d="M720 380H817V340H915V380H1012V340H1110" fill="none" stroke="#A78BFA" stroke-width="4"/>
<path d="M720 450H768V410H817V450H866V410H915V450H963V410H1012V450H1060V410H1110" fill="none" stroke="#A78BFA" stroke-width="4"/>
<path d="M720 480H768V520H915V480H963V520H1110" fill="none" stroke="#FBBF24" stroke-width="5"/>`,
  notgate: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M745 200H820M948 200H1010"/><path d="M820 140L925 200L820 260Z"/><circle cx="935" cy="200" r="10"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 330V550M817 330V550M915 330V550M1012 330V550M1110 330V550"/></g>
<path d="M720 380H817V340H915V380H1012V340H1110" fill="none" stroke="#A78BFA" stroke-width="4"/>
<path d="M720 450H817V490H915V450H1012V490H1110" fill="none" stroke="#FBBF24" stroke-width="5"/>`,
  xnorgate: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M745 170H822M745 230H822M958 200H1010"/><path d="M810 150Q880 150 930 200Q880 250 810 250Q838 200 810 150Z"/><path d="M790 150Q818 200 790 250"/><circle cx="940" cy="200" r="9"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 330V550M817 330V550M915 330V550M1012 330V550M1110 330V550"/></g>
<path d="M720 380H817V340H915V380H1012V340H1110" fill="none" stroke="#A78BFA" stroke-width="4"/>
<path d="M720 450H768V410H817V450H866V410H915V450H963V410H1012V450H1060V410H1110" fill="none" stroke="#A78BFA" stroke-width="4"/>
<path d="M720 480H768V520H866V480H963V520H1060V480H1110" fill="none" stroke="#FBBF24" stroke-width="5"/>`,
  demorgan: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M735 225H780M735 275H780M864 250H900M915 240H945M915 260H945M955 225H982M955 275H982M1070 250H1105"/><path d="M780 205H810A45 45 0 0 1 810 295H780Z"/><circle cx="862" cy="250" r="7"/><circle cx="989" cy="225" r="7"/><circle cx="989" cy="275" r="7"/><path d="M990 205Q1040 205 1070 250Q1040 295 990 295Q1012 250 990 205Z"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 330V550M817 330V550M915 330V550M1012 330V550M1110 330V550"/></g>
<path d="M720 380H817V340H915V380H1012V340H1110" fill="none" stroke="#A78BFA" stroke-width="4"/>
<path d="M720 450H768V410H817V450H866V410H915V450H963V410H1012V450H1060V410H1110" fill="none" stroke="#A78BFA" stroke-width="4"/>
<path d="M720 480H866V520H915V480H1060V520H1110" fill="none" stroke="#FBBF24" stroke-width="5"/>`,
  lowpass: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M740 180H800M880 180H1080M970 180V222M970 236V290M740 290H1080M740 180V290"/><rect x="800" y="166" width="80" height="28" rx="4"/><path d="M940 222h60M940 236h60"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 380H1110M720 460H1110M720 540H1110M817 340V550M915 340V550M1012 340V550"/></g>
<path d="M720 365H880C930 365 950 380 975 420S1050 520 1110 545" fill="none" stroke="#F472B6" stroke-width="5"/>
<path d="M915 340V550" stroke="#94A3B8" stroke-width="2" stroke-dasharray="6 6"/>`,
  highpass: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M740 180H833M847 180H1080M970 180V210M970 260V290M740 290H1080M740 180V290"/><path d="M833 160v40M847 160v40"/><rect x="956" y="210" width="28" height="50" rx="4"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 380H1110M720 460H1110M720 540H1110M817 340V550M915 340V550M1012 340V550"/></g>
<path d="M720 545C780 520 855 470 880 420S930 365 955 365H1110" fill="none" stroke="#34D399" stroke-width="5"/>
<path d="M915 340V550" stroke="#94A3B8" stroke-width="2" stroke-dasharray="6 6"/>`,
  bandpass: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M740 180H770M850 180H893M907 180H1080M1000 180V210M1000 260V290M740 290H1080M740 180V290"/><path d="M770 180q10-22 20 0q10-22 20 0q10-22 20 0q10-22 20 0"/><path d="M893 160v40M907 160v40"/><rect x="986" y="210" width="28" height="50" rx="4"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 380H1110M720 460H1110M720 540H1110M817 340V550M915 340V550M1012 340V550"/></g>
<path d="M720 545C800 530 860 480 890 420S905 362 915 362S940 380 955 420S1030 530 1110 545" fill="none" stroke="#FBBF24" stroke-width="5"/>
<path d="M720 540C790 510 850 450 880 410S905 372 915 372S950 390 975 420S1040 505 1110 530" fill="none" stroke="#22D3EE" stroke-width="3" stroke-opacity="0.7"/>`,
  ohm: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M760 172V150H1060V190M1060 250V290H760V208"/><rect x="1046" y="190" width="28" height="60" rx="4"/><circle cx="760" cy="190" r="18"/><path d="M760 178v10M755 183h10M755 198h10"/><circle cx="910" cy="150" r="16" fill="#0B1320"/></g>
<text x="910" y="157" font-family="sans-serif" font-size="18" font-weight="700" fill="#FFFFFF" text-anchor="middle">A</text>
<g stroke="#1E293B" stroke-width="2"><path d="M720 380H1110M720 460H1110M720 540H1110M817 340V550M915 340V550M1012 340V550"/></g>
<path d="M720 540L1000 345" stroke="#22D3EE" stroke-width="5"/><path d="M720 540L1110 400" stroke="#F472B6" stroke-width="5"/><path d="M720 540L1110 470" stroke="#34D399" stroke-width="5"/>`,
  divider: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M760 172V140H900V150M900 200V215M900 265V300H760V208M900 208H1060"/><rect x="886" y="150" width="28" height="50" rx="4"/><rect x="886" y="215" width="28" height="50" rx="4"/><circle cx="760" cy="190" r="18"/><path d="M760 178v10M755 183h10M755 198h10"/><circle cx="1060" cy="208" r="7"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 380H1110M720 460H1110M720 540H1110M817 340V550M915 340V550M1012 340V550"/></g>
<path d="M720 375H1110" stroke="#94A3B8" stroke-width="2" stroke-dasharray="6 6"/>
<path d="M720 540C820 540 860 530 900 480S990 385 1110 378" fill="none" stroke="#F472B6" stroke-width="5"/>`,
  seriesparallel: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M740 190H780M840 190H880M940 190H980M1040 190H1090"/><rect x="780" y="176" width="60" height="28" rx="4"/><rect x="880" y="176" width="60" height="28" rx="4"/><rect x="980" y="176" width="60" height="28" rx="4"/></g>
<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M740 360H1090M740 520H1090M820 360V410M820 470V520M915 360V410M915 470V520M1010 360V410M1010 470V520"/><rect x="806" y="410" width="28" height="60" rx="4"/><rect x="901" y="410" width="28" height="60" rx="4"/><rect x="996" y="410" width="28" height="60" rx="4"/></g>
<g fill="#22D3EE"><path d="M845 385l8 12h-16z" transform="rotate(180 845 391)"/><path d="M940 385l8 12h-16z" transform="rotate(180 940 391)"/><path d="M1035 385l8 12h-16z" transform="rotate(180 1035 391)"/></g>
<path d="M750 240H1080" stroke="#F472B6" stroke-width="4"/><path d="M1080 240l-12-7v14z" fill="#F472B6"/>`,
  kirchhoff: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M740 172V140H800M850 140H980M1030 140H1080V172M1080 208V300H740V208M910 140V195M910 245V300"/><rect x="896" y="195" width="28" height="50" rx="4"/><rect x="800" y="128" width="50" height="24" rx="4"/><rect x="980" y="128" width="50" height="24" rx="4"/><circle cx="740" cy="190" r="18"/><path d="M740 178v10M735 183h10M735 198h10"/><circle cx="1080" cy="190" r="18"/><path d="M1080 178v10M1075 183h10M1075 198h10"/></g>
<circle cx="910" cy="140" r="6" fill="#FFFFFF"/><g fill="none" stroke="#34D399" stroke-width="3"><path d="M800 230A26 26 0 1 1 826 256"/><path d="M1000 230A26 26 0 1 1 1026 256"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 380H1110M720 460H1110M720 540H1110M817 340V550M915 340V550M1012 340V550"/></g>
<path d="M720 400L1110 500" stroke="#A78BFA" stroke-width="5"/><path d="M720 520L1110 380" stroke="#F472B6" stroke-width="5"/><path d="M720 470L1110 440" stroke="#34D399" stroke-width="5"/>`,
  superposition: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M740 172V140H800M850 140H980M1030 140H1080V172M1080 208V300H740V208M910 140V195M910 245V300"/><rect x="896" y="195" width="28" height="50" rx="4"/><rect x="800" y="128" width="50" height="24" rx="4"/><rect x="980" y="128" width="50" height="24" rx="4"/><circle cx="740" cy="190" r="18"/><path d="M740 178v10M735 183h10M735 198h10"/><path d="M1080 172V208"/></g>
<text x="1080" y="250" font-family="sans-serif" font-size="18" font-weight="700" fill="#94A3B8" text-anchor="middle">short</text>
<g stroke="#1E293B" stroke-width="2"><path d="M720 380H1110M720 460H1110M720 540H1110M817 340V550M915 340V550M1012 340V550"/></g>
<path d="M720 420H1110" stroke="#A78BFA" stroke-width="5"/><path d="M720 520L1110 440" stroke="#22D3EE" stroke-width="5"/><path d="M720 480L1110 360" stroke="#FBBF24" stroke-width="6"/>`,
  thevenin: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M760 172V140H850M920 140H1000M760 208V290H1000M1000 140H1060V180M1060 250V290H1000"/><rect x="850" y="127" width="70" height="26" rx="4"/><rect x="1046" y="180" width="28" height="70" rx="4" stroke="#F472B6"/><circle cx="760" cy="190" r="18"/><path d="M760 178v10M755 183h10M755 198h10"/></g>
<circle cx="1000" cy="140" r="7" fill="#0B1320" stroke="#FFFFFF" stroke-width="3"/><circle cx="1000" cy="290" r="7" fill="#0B1320" stroke="#FFFFFF" stroke-width="3"/>
<g stroke="#1E293B" stroke-width="2"><path d="M720 380H1110M720 460H1110M720 540H1110M817 340V550M915 340V550M1012 340V550"/></g>
<path d="M915 345V545" stroke="#34D399" stroke-width="2" stroke-dasharray="6 6"/>
<path d="M720 535C820 530 860 345 915 345S1010 530 1110 535" fill="none" stroke="#FBBF24" stroke-width="5"/>`,
  multiplier: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M740 160H1080M800 300H1080M800 300L860 160L920 300L980 160L1040 300"/><path d="M790 146v28M802 146v28M910 146v28M922 146v28M850 286v28M862 286v28M970 286v28M982 286v28"/></g>
<g fill="#FFFFFF"><path d="M823 236l12-14 4 18z"/><path d="M883 222l12 14-16 4z"/><path d="M943 236l12-14 4 18z"/><path d="M1003 222l12 14-16 4z"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 420H1110M720 520H1110M817 360V540M915 360V540M1012 360V540"/></g>
<path d="M720 470C744 420 768 420 793 470S841 520 866 470S914 420 939 470S987 520 1012 470S1060 420 1085 470" fill="none" stroke="#A78BFA" stroke-width="3" stroke-opacity="0.7"/>
<path d="M720 530L760 530L770 500L815 500L825 460L870 460L880 430L925 430L935 410L1110 410" fill="none" stroke="#F472B6" stroke-width="5"/>`,
  diode: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M760 230H880M950 230H1080"/><path d="M880 190V270L950 230Z" fill="#FFFFFF"/><path d="M950 186V274"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 450H1110M900 340V560"/></g>
<path d="M900 450H960C990 450 1000 440 1010 410C1020 380 1025 360 1030 340" fill="none" stroke="#F472B6" stroke-width="5"/>
<path d="M752 560C758 510 764 466 790 462H900" fill="none" stroke="#FBBF24" stroke-width="4"/>`,
  schottky: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M760 230H880M960 230H1080"/><path d="M880 190V270L950 230Z" fill="#FFFFFF"/><path d="M938 184V190H950V270H962V276"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 420H1110M720 520H1110M817 360V540M915 360V540M1012 360V540"/></g>
<path d="M720 530H800C840 530 850 520 860 500C875 460 880 420 890 380" fill="none" stroke="#34D399" stroke-width="5"/>
<path d="M720 530H900C940 530 950 520 960 500C975 460 980 420 990 380" fill="none" stroke="#F472B6" stroke-width="4"/>`,
  led: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M760 230H880M950 230H1080"/><path d="M880 190V270L950 230Z" fill="#FFFFFF"/><path d="M950 186V274"/></g>
<g stroke="#FB7185" stroke-width="4" fill="none"><path d="M965 180l40 -36M990 200l40 -36"/></g><g fill="#FB7185"><path d="M1012 136l-4 18 -12 -12z"/><path d="M1037 156l-4 18 -12 -12z"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 420H1110M720 520H1110M817 360V540M915 360V540M1012 360V540"/></g>
<path d="M720 530H820C860 530 870 520 880 495C892 460 898 420 905 380" fill="none" stroke="#FB7185" stroke-width="5"/>
<path d="M720 530H960C1000 530 1010 520 1020 495C1032 460 1038 420 1045 380" fill="none" stroke="#60A5FA" stroke-width="5"/>`,
  photodiode: `<g fill="none" stroke="#FFFFFF" stroke-width="3"><path d="M760 250H880M960 250H1080"/><path d="M880 210V290L950 250Z" fill="#FFFFFF"/><path d="M950 206V294"/></g>
<g stroke="#FBBF24" stroke-width="4"><path d="M1000 130L948 186M1040 150L988 206"/></g><g fill="#FBBF24"><path d="M940 196l6-22 14 12z"/><path d="M980 216l6-22 14 12z"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 420H1110M720 520H1110M817 360V540M915 360V540M1012 360V540"/></g>
<path d="M720 380H1040C1060 380 1065 370 1070 340" fill="none" stroke="#94A3B8" stroke-width="3"/>
<path d="M720 450H1040C1062 450 1068 420 1075 340" fill="none" stroke="#22D3EE" stroke-width="4"/>
<path d="M720 520H1040C1064 520 1072 470 1080 340" fill="none" stroke="#F472B6" stroke-width="5"/>`,
  opamp: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M850 150V330L1010 240Z"/><path d="M760 190H850M760 290H850M1010 240H1090"/></g>
<g fill="#FFFFFF" font-family="DejaVu Sans, sans-serif" font-size="40" font-weight="700"><text x="866" y="204">−</text><text x="866" y="304">+</text></g>
<path d="M720 470C760 400 800 400 840 470S920 540 960 470S1040 400 1080 470" fill="none" stroke="#22D3EE" stroke-width="5"/>`,
  inverting: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M900 170V330L1040 250Z"/><path d="M730 210H780M840 210H900M870 210V130H930M990 130H1060V250M1040 250H1100M900 290H870V340"/><rect x="780" y="196" width="60" height="28" rx="4"/><rect x="930" y="116" width="60" height="28" rx="4"/><path d="M850 340H890M858 352H882M866 364H874"/></g>
<g fill="#FFFFFF" font-family="DejaVu Sans, sans-serif" font-size="34" font-weight="700"><text x="912" y="222">−</text><text x="912" y="304">+</text></g>
<path d="M720 470C760 420 800 420 840 470S920 520 960 470" fill="none" stroke="#FBBF24" stroke-width="4"/><path d="M840 470C880 560 920 560 960 470S1040 380 1080 470" fill="none" stroke="#22D3EE" stroke-width="5"/>`,
  noninverting: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M900 170V330L1040 250Z"/><path d="M730 210H900M900 290H800V450H900M960 450H1070V250M1040 250H1100M860 290V320M860 376V392M840 392H880M848 404H872M856 416H864"/><rect x="846" y="320" width="28" height="56" rx="4"/><rect x="900" y="436" width="60" height="28" rx="4"/></g>
<g fill="#FFFFFF" font-family="DejaVu Sans, sans-serif" font-size="34" font-weight="700"><text x="912" y="222">+</text><text x="912" y="304">−</text></g>
<path d="M720 540C760 515 800 515 840 540S920 565 960 540" fill="none" stroke="#FBBF24" stroke-width="4"/><path d="M840 540C880 480 920 480 960 540S1040 600 1080 540" fill="none" stroke="#22D3EE" stroke-width="5"/>`,
  follower: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M900 170V330L1040 250Z"/><path d="M730 210H900M900 290H860V380H1070V250M1040 250H1100"/></g>
<g fill="#FFFFFF" font-family="DejaVu Sans, sans-serif" font-size="34" font-weight="700"><text x="912" y="222">+</text><text x="912" y="304">−</text></g>
<path d="M720 500C760 440 800 440 840 500S920 560 960 500S1040 440 1080 500" fill="none" stroke="#FBBF24" stroke-width="8" opacity="0.5"/><path d="M720 500C760 440 800 440 840 500S920 560 960 500S1040 440 1080 500" fill="none" stroke="#22D3EE" stroke-width="4"/>`,
  summing: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M920 190V350L1060 270Z"/><path d="M720 150H760M820 150H860M720 230H760M820 230H860M720 310H760M820 310H860M860 150V310M860 230H920M860 150V110H950M1010 110H1080V270M1060 270H1110M920 330H890V370"/><rect x="760" y="136" width="60" height="28" rx="4"/><rect x="760" y="216" width="60" height="28" rx="4"/><rect x="760" y="296" width="60" height="28" rx="4"/><rect x="950" y="96" width="60" height="28" rx="4"/><path d="M870 370H910M878 382H902M886 394H894"/></g>
<g fill="#FFFFFF" font-family="DejaVu Sans, sans-serif" font-size="34" font-weight="700"><text x="932" y="242">−</text><text x="932" y="324">+</text></g>
<path d="M720 480H1100" stroke="#A78BFA" stroke-width="4"/><path d="M720 520C760 470 800 470 840 520S920 570 960 520S1040 470 1080 520" fill="none" stroke="#22D3EE" stroke-width="5"/>`,
  difference: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M920 170V330L1060 250Z"/><path d="M720 210H770M830 210H920M870 210V130H950M1010 130H1080V250M1060 250H1110M720 290H770M830 290H920M880 290V310M880 366V380M860 380H900M868 392H892M876 404H884"/><rect x="770" y="196" width="60" height="28" rx="4"/><rect x="770" y="276" width="60" height="28" rx="4"/><rect x="950" y="116" width="60" height="28" rx="4"/><rect x="866" y="310" width="28" height="56" rx="4"/></g>
<g fill="#FFFFFF" font-family="DejaVu Sans, sans-serif" font-size="34" font-weight="700"><text x="932" y="222">−</text><text x="932" y="304">+</text></g>
<path d="M720 470C760 430 800 430 840 470S920 510 960 470S1040 430 1080 470" fill="none" stroke="#F472B6" stroke-width="3" opacity="0.7"/><path d="M720 500C760 460 800 460 840 500S920 540 960 500S1040 460 1080 500" fill="none" stroke="#FBBF24" stroke-width="3" opacity="0.7"/><path d="M720 545H1100" stroke="#22D3EE" stroke-width="5"/>`,
  comparator: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M900 170V330L1040 250Z"/><path d="M730 210H900M800 290H900M800 290V330M1040 250H1080M1080 300H1110V200H1140V300H1170"/><path d="M784 330h32M790 342h20"/></g>`,
  schmitt: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M900 170V330L1040 250Z"/><path d="M730 210H900M900 290H870V400H1080V250M1040 250H1100M870 400V420M955 400H990"/><rect x="930" y="386" width="60" height="28" rx="4"/><path d="M1090 330H1130V420H1160M1110 330V420H1150V330"/></g>`,
  integrator: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M900 170V330L1040 250Z"/><path d="M730 210H780M840 210H900M870 210V130H940M960 130H1060V250M1040 250H1100M900 290H870V340M940 110V150M960 110V150"/><rect x="780" y="196" width="60" height="28" rx="4"/><path d="M850 340H890M858 352H882M866 364H874"/></g>`,
  pwm: `<g stroke="#1E293B" stroke-width="2"><path d="M720 200H1110M720 290H1110M720 400H1110M720 490H1110M817 170V520M915 170V520M1012 170V520"/></g>
<path d="M730 290V200H750V290H817V200H857V290H915V200H975V290H1012V200H1092V290H1100" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linejoin="round"/>
<path d="M730 480C780 470 800 455 840 450S900 430 940 425S1020 410 1100 405" fill="none" stroke="#F472B6" stroke-width="5"/>`,
  streetlight: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M800 520V230Q800 190 840 190H960"/><path d="M930 190H1010L990 230H950Z" fill="#FBBF24" stroke="#FBBF24"/><path d="M740 520H880"/></g>
<g stroke="#FBBF24" stroke-width="3" opacity="0.8"><path d="M955 250L930 320M970 250V330M985 250L1010 320"/></g>
<circle cx="1060" cy="420" r="34" fill="none" stroke="#22D3EE" stroke-width="4"/><path d="M1046 406L1074 434M1074 406L1046 434" stroke="#22D3EE" stroke-width="3"/><path d="M1000 360L1030 390M1012 346L1042 376" stroke="#F472B6" stroke-width="3"/>`,
  cmos: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M840 150H1000M920 150V200M920 290V380M920 470V520M860 520H980"/><path d="M920 200V215H895V275H920V290M886 220V270M920 380V395H895V455H920V470M886 400V450"/><circle cx="878" cy="245" r="7"/><path d="M871 245H820V425H886M760 335H820M920 335H1040"/></g>
<path d="M1050 200H1070Q1080 330 1090 335Q1100 340 1110 470" fill="none" stroke="#22D3EE" stroke-width="4"/>`,
  capacitor: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M760 250H830M830 190V310M860 190V310M860 250H930"/><path d="M1000 290V340M1040 290V340"/></g>
<circle cx="1020" cy="235" r="62" fill="#FDE68A" stroke="#FFFFFF" stroke-width="4"/>
<text x="1020" y="246" font-family="DejaVu Sans Mono, monospace" font-size="34" font-weight="700" fill="#0F172A" text-anchor="middle">104</text>
<path d="M740 380H1110M740 380V530" stroke="#94A3B8" stroke-width="2"/>
<path d="M740 530C800 420 880 400 1110 392" fill="none" stroke="#22D3EE" stroke-width="5"/>
<path d="M740 530C820 440 920 420 1110 408" fill="none" stroke="#F472B6" stroke-width="4" stroke-dasharray="10 8"/>`,
  captest: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M780 200V300M740 300H820M740 325H820M780 325V430"/><rect x="900" y="170" width="190" height="260" rx="22"/><rect x="930" y="200" width="130" height="70" rx="8"/></g>
<path d="M945 245H975M990 245H1045" stroke="#34D399" stroke-width="6"/><circle cx="995" cy="350" r="40" fill="none" stroke="#FBBF24" stroke-width="4"/><path d="M995 350L1020 325" stroke="#FBBF24" stroke-width="4"/>
<path d="M730 510Q800 420 880 400T1100 380" fill="none" stroke="#F472B6" stroke-width="4"/>`,
  am: `<path d="M720.0 228.0L720.5 230.5L721.0 237.7L721.5 249.4L722.0 265.1L722.5 284.1L723.0 305.5L723.5 328.3L724.0 351.7L724.5 374.5L725.0 395.7L725.5 414.5L726.0 430.0L726.5 441.5L727.0 448.5L727.5 450.8L728.0 448.2L728.5 440.9L729.0 429.2L729.5 413.6L730.0 394.9L730.5 373.9L731.0 351.4L731.5 328.6L732.0 306.3L732.5 285.7L733.0 267.5L733.5 252.6L734.0 241.5L734.5 234.9L735.0 232.8L735.5 235.5L736.0 242.7L736.5 254.1L737.0 269.2L737.5 287.3L738.0 307.5L738.5 329.0L739.0 350.9L739.5 372.1L740.0 391.8L740.5 409.0L741.0 423.1L741.5 433.5L742.0 439.7L742.5 441.4L743.0 438.8L743.5 431.8L744.0 420.9L744.5 406.6L745.0 389.5L745.5 370.5L746.0 350.3L746.5 329.8L747.0 310.0L747.5 291.7L748.0 275.7L748.5 262.7L749.0 253.2L749.5 247.7L750.0 246.1L750.5 248.7L751.0 255.3L751.5 265.4L752.0 278.7L752.5 294.5L753.0 312.1L753.5 330.6L754.0 349.3L754.5 367.4L755.0 384.0L755.5 398.5L756.0 410.2L756.5 418.7L757.0 423.7L757.5 424.9L758.0 422.4L758.5 416.4L759.0 407.1L759.5 395.1L760.0 380.8L760.5 365.0L761.0 348.4L761.5 331.7L762.0 315.6L762.5 300.8L763.0 288.0L763.5 277.6L764.0 270.2L764.5 265.9L765.0 264.9L765.5 267.2L766.0 272.7L766.5 280.9L767.0 291.6L767.5 304.2L768.0 318.1L768.5 332.6L769.0 347.3L769.5 361.3L770.0 374.2L770.5 385.3L771.0 394.2L771.5 400.6L772.0 404.2L772.5 404.9L773.0 402.9L773.5 398.1L774.0 390.9L774.5 381.7L775.0 370.8L775.5 358.8L776.0 346.3L776.5 333.8L777.0 321.8L777.5 310.8L778.0 301.4L778.5 293.9L779.0 288.5L779.5 285.5L780.0 284.9L780.5 286.7L781.0 290.8L781.5 296.9L782.0 304.8L782.5 314.0L783.0 324.1L783.5 334.7L784.0 345.2L784.5 355.3L785.0 364.5L785.5 372.4L786.0 378.7L786.5 383.2L787.0 385.7L787.5 386.1L788.0 384.6L788.5 381.1L789.0 376.0L789.5 369.4L790.0 361.7L790.5 353.3L791.0 344.4L791.5 335.6L792.0 327.2L792.5 319.5L793.0 313.0L793.5 307.7L794.0 303.9L794.5 301.8L795.0 301.4L795.5 302.7L796.0 305.6L796.5 309.9L797.0 315.4L797.5 321.8L798.0 328.9L798.5 336.3L799.0 343.7L799.5 350.8L800.0 357.3L800.5 362.8L801.0 367.3L801.5 370.6L802.0 372.4L802.5 372.8L803.0 371.8L803.5 369.4L804.0 365.8L804.5 361.2L805.0 355.7L805.5 349.6L806.0 343.2L806.5 336.8L807.0 330.6L807.5 324.9L808.0 320.0L808.5 315.9L809.0 313.0L809.5 311.3L810.0 310.8L810.5 311.6L811.0 313.6L811.5 316.7L812.0 320.8L812.5 325.7L813.0 331.2L813.5 337.0L814.0 343.0L814.5 348.7L815.0 354.1L815.5 358.8L816.0 362.7L816.5 365.6L817.0 367.4L817.5 368.0L818.0 367.4L818.5 365.6L819.0 362.7L819.5 358.8L820.0 354.1L820.5 348.7L821.0 343.0L821.5 337.0L822.0 331.2L822.5 325.7L823.0 320.8L823.5 316.7L824.0 313.6L824.5 311.6L825.0 310.8L825.5 311.3L826.0 313.0L826.5 315.9L827.0 320.0L827.5 324.9L828.0 330.6L828.5 336.8L829.0 343.2L829.5 349.6L830.0 355.7L830.5 361.2L831.0 365.8L831.5 369.4L832.0 371.8L832.5 372.8L833.0 372.4L833.5 370.6L834.0 367.3L834.5 362.8L835.0 357.3L835.5 350.8L836.0 343.7L836.5 336.3L837.0 328.9L837.5 321.8L838.0 315.4L838.5 309.9L839.0 305.6L839.5 302.7L840.0 301.4L840.5 301.8L841.0 303.9L841.5 307.7L842.0 313.0L842.5 319.5L843.0 327.2L843.5 335.6L844.0 344.4L844.5 353.3L845.0 361.7L845.5 369.4L846.0 376.0L846.5 381.1L847.0 384.6L847.5 386.1L848.0 385.7L848.5 383.2L849.0 378.7L849.5 372.4L850.0 364.5L850.5 355.3L851.0 345.2L851.5 334.7L852.0 324.1L852.5 314.0L853.0 304.8L853.5 296.9L854.0 290.8L854.5 286.7L855.0 284.9L855.5 285.5L856.0 288.5L856.5 293.9L857.0 301.4L857.5 310.8L858.0 321.8L858.5 333.8L859.0 346.3L859.5 358.8L860.0 370.8L860.5 381.7L861.0 390.9L861.5 398.1L862.0 402.9L862.5 404.9L863.0 404.2L863.5 400.6L864.0 394.2L864.5 385.3L865.0 374.2L865.5 361.3L866.0 347.3L866.5 332.6L867.0 318.1L867.5 304.2L868.0 291.6L868.5 280.9L869.0 272.7L869.5 267.2L870.0 264.9L870.5 265.9L871.0 270.2L871.5 277.6L872.0 288.0L872.5 300.8L873.0 315.6L873.5 331.7L874.0 348.4L874.5 365.0L875.0 380.8L875.5 395.1L876.0 407.1L876.5 416.4L877.0 422.4L877.5 424.9L878.0 423.7L878.5 418.7L879.0 410.2L879.5 398.5L880.0 384.0L880.5 367.4L881.0 349.3L881.5 330.6L882.0 312.1L882.5 294.5L883.0 278.7L883.5 265.4L884.0 255.3L884.5 248.7L885.0 246.1L885.5 247.7L886.0 253.2L886.5 262.7L887.0 275.7L887.5 291.7L888.0 310.0L888.5 329.8L889.0 350.3L889.5 370.5L890.0 389.5L890.5 406.6L891.0 420.9L891.5 431.8L892.0 438.8L892.5 441.4L893.0 439.7L893.5 433.5L894.0 423.1L894.5 409.0L895.0 391.8L895.5 372.1L896.0 350.9L896.5 329.0L897.0 307.5L897.5 287.3L898.0 269.2L898.5 254.1L899.0 242.7L899.5 235.5L900.0 232.8L900.5 234.9L901.0 241.5L901.5 252.6L902.0 267.5L902.5 285.7L903.0 306.3L903.5 328.6L904.0 351.4L904.5 373.9L905.0 394.9L905.5 413.6L906.0 429.2L906.5 440.9L907.0 448.2L907.5 450.8L908.0 448.5L908.5 441.5L909.0 430.0L909.5 414.5L910.0 395.7L910.5 374.5L911.0 351.7L911.5 328.3L912.0 305.5L912.5 284.1L913.0 265.1L913.5 249.4L914.0 237.7L914.5 230.5L915.0 228.0L915.5 230.5L916.0 237.7L916.5 249.4L917.0 265.1L917.5 284.1L918.0 305.5L918.5 328.3L919.0 351.7L919.5 374.5L920.0 395.7L920.5 414.5L921.0 430.0L921.5 441.5L922.0 448.5L922.5 450.8L923.0 448.2L923.5 440.9L924.0 429.2L924.5 413.6L925.0 394.9L925.5 373.9L926.0 351.4L926.5 328.6L927.0 306.3L927.5 285.7L928.0 267.5L928.5 252.6L929.0 241.5L929.5 234.9L930.0 232.8L930.5 235.5L931.0 242.7L931.5 254.1L932.0 269.2L932.5 287.3L933.0 307.5L933.5 329.0L934.0 350.9L934.5 372.1L935.0 391.8L935.5 409.0L936.0 423.1L936.5 433.5L937.0 439.7L937.5 441.4L938.0 438.8L938.5 431.8L939.0 420.9L939.5 406.6L940.0 389.5L940.5 370.5L941.0 350.3L941.5 329.8L942.0 310.0L942.5 291.7L943.0 275.7L943.5 262.7L944.0 253.2L944.5 247.7L945.0 246.1L945.5 248.7L946.0 255.3L946.5 265.4L947.0 278.7L947.5 294.5L948.0 312.1L948.5 330.6L949.0 349.3L949.5 367.4L950.0 384.0L950.5 398.5L951.0 410.2L951.5 418.7L952.0 423.7L952.5 424.9L953.0 422.4L953.5 416.4L954.0 407.1L954.5 395.1L955.0 380.8L955.5 365.0L956.0 348.4L956.5 331.7L957.0 315.6L957.5 300.8L958.0 288.0L958.5 277.6L959.0 270.2L959.5 265.9L960.0 264.9L960.5 267.2L961.0 272.7L961.5 280.9L962.0 291.6L962.5 304.2L963.0 318.1L963.5 332.6L964.0 347.3L964.5 361.3L965.0 374.2L965.5 385.3L966.0 394.2L966.5 400.6L967.0 404.2L967.5 404.9L968.0 402.9L968.5 398.1L969.0 390.9L969.5 381.7L970.0 370.8L970.5 358.8L971.0 346.3L971.5 333.8L972.0 321.8L972.5 310.8L973.0 301.4L973.5 293.9L974.0 288.5L974.5 285.5L975.0 284.9L975.5 286.7L976.0 290.8L976.5 296.9L977.0 304.8L977.5 314.0L978.0 324.1L978.5 334.7L979.0 345.2L979.5 355.3L980.0 364.5L980.5 372.4L981.0 378.7L981.5 383.2L982.0 385.7L982.5 386.1L983.0 384.6L983.5 381.1L984.0 376.0L984.5 369.4L985.0 361.7L985.5 353.3L986.0 344.4L986.5 335.6L987.0 327.2L987.5 319.5L988.0 313.0L988.5 307.7L989.0 303.9L989.5 301.8L990.0 301.4L990.5 302.7L991.0 305.6L991.5 309.9L992.0 315.4L992.5 321.8L993.0 328.9L993.5 336.3L994.0 343.7L994.5 350.8L995.0 357.3L995.5 362.8L996.0 367.3L996.5 370.6L997.0 372.4L997.5 372.8L998.0 371.8L998.5 369.4L999.0 365.8L999.5 361.2L1000.0 355.7L1000.5 349.6L1001.0 343.2L1001.5 336.8L1002.0 330.6L1002.5 324.9L1003.0 320.0L1003.5 315.9L1004.0 313.0L1004.5 311.3L1005.0 310.8L1005.5 311.6L1006.0 313.6L1006.5 316.7L1007.0 320.8L1007.5 325.7L1008.0 331.2L1008.5 337.0L1009.0 343.0L1009.5 348.7L1010.0 354.1L1010.5 358.8L1011.0 362.7L1011.5 365.6L1012.0 367.4L1012.5 368.0L1013.0 367.4L1013.5 365.6L1014.0 362.7L1014.5 358.8L1015.0 354.1L1015.5 348.7L1016.0 343.0L1016.5 337.0L1017.0 331.2L1017.5 325.7L1018.0 320.8L1018.5 316.7L1019.0 313.6L1019.5 311.6L1020.0 310.8L1020.5 311.3L1021.0 313.0L1021.5 315.9L1022.0 320.0L1022.5 324.9L1023.0 330.6L1023.5 336.8L1024.0 343.2L1024.5 349.6L1025.0 355.7L1025.5 361.2L1026.0 365.8L1026.5 369.4L1027.0 371.8L1027.5 372.8L1028.0 372.4L1028.5 370.6L1029.0 367.3L1029.5 362.8L1030.0 357.3L1030.5 350.8L1031.0 343.7L1031.5 336.3L1032.0 328.9L1032.5 321.8L1033.0 315.4L1033.5 309.9L1034.0 305.6L1034.5 302.7L1035.0 301.4L1035.5 301.8L1036.0 303.9L1036.5 307.7L1037.0 313.0L1037.5 319.5L1038.0 327.2L1038.5 335.6L1039.0 344.4L1039.5 353.3L1040.0 361.7L1040.5 369.4L1041.0 376.0L1041.5 381.1L1042.0 384.6L1042.5 386.1L1043.0 385.7L1043.5 383.2L1044.0 378.7L1044.5 372.4L1045.0 364.5L1045.5 355.3L1046.0 345.2L1046.5 334.7L1047.0 324.1L1047.5 314.0L1048.0 304.8L1048.5 296.9L1049.0 290.8L1049.5 286.7L1050.0 284.9L1050.5 285.5L1051.0 288.5L1051.5 293.9L1052.0 301.4L1052.5 310.8L1053.0 321.8L1053.5 333.8L1054.0 346.3L1054.5 358.8L1055.0 370.8L1055.5 381.7L1056.0 390.9L1056.5 398.1L1057.0 402.9L1057.5 404.9L1058.0 404.2L1058.5 400.6L1059.0 394.2L1059.5 385.3L1060.0 374.2L1060.5 361.3L1061.0 347.3L1061.5 332.6L1062.0 318.1L1062.5 304.2L1063.0 291.6L1063.5 280.9L1064.0 272.7L1064.5 267.2L1065.0 264.9L1065.5 265.9L1066.0 270.2L1066.5 277.6L1067.0 288.0L1067.5 300.8L1068.0 315.6L1068.5 331.7L1069.0 348.4L1069.5 365.0L1070.0 380.8L1070.5 395.1L1071.0 407.1L1071.5 416.4L1072.0 422.4L1072.5 424.9L1073.0 423.7L1073.5 418.7L1074.0 410.2L1074.5 398.5L1075.0 384.0L1075.5 367.4L1076.0 349.3L1076.5 330.6L1077.0 312.1L1077.5 294.5L1078.0 278.7L1078.5 265.4L1079.0 255.3L1079.5 248.7L1080.0 246.1L1080.5 247.7L1081.0 253.2L1081.5 262.7L1082.0 275.7L1082.5 291.7L1083.0 310.0L1083.5 329.8L1084.0 350.3L1084.5 370.5L1085.0 389.5L1085.5 406.6L1086.0 420.9L1086.5 431.8L1087.0 438.8L1087.5 441.4L1088.0 439.7L1088.5 433.5L1089.0 423.1L1089.5 409.0L1090.0 391.8L1090.5 372.1L1091.0 350.9L1091.5 329.0L1092.0 307.5L1092.5 287.3L1093.0 269.2L1093.5 254.1L1094.0 242.7L1094.5 235.5L1095.0 232.8L1095.5 234.9L1096.0 241.5L1096.5 252.6L1097.0 267.5L1097.5 285.7L1098.0 306.3L1098.5 328.6L1099.0 351.4L1099.5 373.9L1100.0 394.9L1100.5 413.6L1101.0 429.2L1101.5 440.9L1102.0 448.2L1102.5 450.8L1103.0 448.5L1103.5 441.5L1104.0 430.0L1104.5 414.5L1105.0 395.7L1105.5 374.5L1106.0 351.7L1106.5 328.3L1107.0 305.5L1107.5 284.1L1108.0 265.1L1108.5 249.4L1109.0 237.7L1109.5 230.5L1110.0 228.0" fill="none" stroke="#FBBF24" stroke-width="2.5"/><path d="M720.0 228.0L723.0 228.2L726.0 228.8L729.0 229.8L732.0 231.1L735.0 232.8L738.0 234.9L741.0 237.3L744.0 239.9L747.0 242.9L750.0 246.1L753.0 249.6L756.0 253.2L759.0 257.0L762.0 260.9L765.0 264.9L768.0 269.0L771.0 273.0L774.0 277.1L777.0 281.0L780.0 284.9L783.0 288.6L786.0 292.2L789.0 295.5L792.0 298.6L795.0 301.4L798.0 304.0L801.0 306.2L804.0 308.1L807.0 309.6L810.0 310.8L813.0 311.6L816.0 312.0L819.0 312.0L822.0 311.6L825.0 310.8L828.0 309.6L831.0 308.1L834.0 306.2L837.0 304.0L840.0 301.4L843.0 298.6L846.0 295.5L849.0 292.2L852.0 288.6L855.0 284.9L858.0 281.0L861.0 277.1L864.0 273.0L867.0 269.0L870.0 264.9L873.0 260.9L876.0 257.0L879.0 253.2L882.0 249.6L885.0 246.1L888.0 242.9L891.0 239.9L894.0 237.3L897.0 234.9L900.0 232.8L903.0 231.1L906.0 229.8L909.0 228.8L912.0 228.2L915.0 228.0L918.0 228.2L921.0 228.8L924.0 229.8L927.0 231.1L930.0 232.8L933.0 234.9L936.0 237.3L939.0 239.9L942.0 242.9L945.0 246.1L948.0 249.6L951.0 253.2L954.0 257.0L957.0 260.9L960.0 264.9L963.0 269.0L966.0 273.0L969.0 277.1L972.0 281.0L975.0 284.9L978.0 288.6L981.0 292.2L984.0 295.5L987.0 298.6L990.0 301.4L993.0 304.0L996.0 306.2L999.0 308.1L1002.0 309.6L1005.0 310.8L1008.0 311.6L1011.0 312.0L1014.0 312.0L1017.0 311.6L1020.0 310.8L1023.0 309.6L1026.0 308.1L1029.0 306.2L1032.0 304.0L1035.0 301.4L1038.0 298.6L1041.0 295.5L1044.0 292.2L1047.0 288.6L1050.0 284.9L1053.0 281.0L1056.0 277.1L1059.0 273.0L1062.0 269.0L1065.0 264.9L1068.0 260.9L1071.0 257.0L1074.0 253.2L1077.0 249.6L1080.0 246.1L1083.0 242.9L1086.0 239.9L1089.0 237.3L1092.0 234.9L1095.0 232.8L1098.0 231.1L1101.0 229.8L1104.0 228.8L1107.0 228.2L1110.0 228.0" fill="none" stroke="#F472B6" stroke-width="4" stroke-dasharray="10 8"/><path d="M720.0 452.0L723.0 451.8L726.0 451.2L729.0 450.2L732.0 448.9L735.0 447.2L738.0 445.1L741.0 442.7L744.0 440.1L747.0 437.1L750.0 433.9L753.0 430.4L756.0 426.8L759.0 423.0L762.0 419.1L765.0 415.1L768.0 411.0L771.0 407.0L774.0 402.9L777.0 399.0L780.0 395.1L783.0 391.4L786.0 387.8L789.0 384.5L792.0 381.4L795.0 378.6L798.0 376.0L801.0 373.8L804.0 371.9L807.0 370.4L810.0 369.2L813.0 368.4L816.0 368.0L819.0 368.0L822.0 368.4L825.0 369.2L828.0 370.4L831.0 371.9L834.0 373.8L837.0 376.0L840.0 378.6L843.0 381.4L846.0 384.5L849.0 387.8L852.0 391.4L855.0 395.1L858.0 399.0L861.0 402.9L864.0 407.0L867.0 411.0L870.0 415.1L873.0 419.1L876.0 423.0L879.0 426.8L882.0 430.4L885.0 433.9L888.0 437.1L891.0 440.1L894.0 442.7L897.0 445.1L900.0 447.2L903.0 448.9L906.0 450.2L909.0 451.2L912.0 451.8L915.0 452.0L918.0 451.8L921.0 451.2L924.0 450.2L927.0 448.9L930.0 447.2L933.0 445.1L936.0 442.7L939.0 440.1L942.0 437.1L945.0 433.9L948.0 430.4L951.0 426.8L954.0 423.0L957.0 419.1L960.0 415.1L963.0 411.0L966.0 407.0L969.0 402.9L972.0 399.0L975.0 395.1L978.0 391.4L981.0 387.8L984.0 384.5L987.0 381.4L990.0 378.6L993.0 376.0L996.0 373.8L999.0 371.9L1002.0 370.4L1005.0 369.2L1008.0 368.4L1011.0 368.0L1014.0 368.0L1017.0 368.4L1020.0 369.2L1023.0 370.4L1026.0 371.9L1029.0 373.8L1032.0 376.0L1035.0 378.6L1038.0 381.4L1041.0 384.5L1044.0 387.8L1047.0 391.4L1050.0 395.1L1053.0 399.0L1056.0 402.9L1059.0 407.0L1062.0 411.0L1065.0 415.1L1068.0 419.1L1071.0 423.0L1074.0 426.8L1077.0 430.4L1080.0 433.9L1083.0 437.1L1086.0 440.1L1089.0 442.7L1092.0 445.1L1095.0 447.2L1098.0 448.9L1101.0 450.2L1104.0 451.2L1107.0 451.8L1110.0 452.0" fill="none" stroke="#F472B6" stroke-width="4" stroke-dasharray="10 8"/>`,
  pid: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><circle cx="770" cy="210" r="22"/><path d="M720 210H748M792 210H840M960 210H990M1080 210H1110M1095 210V290H770V232"/><rect x="840" y="175" width="120" height="70" rx="8"/><rect x="990" y="180" width="90" height="60" rx="8"/><path d="M732 196V204M728 200H736M778 262H786"/></g>
<text x="900" y="219" font-family="DejaVu Sans Mono, monospace" font-size="26" font-weight="700" fill="#FBBF24" text-anchor="middle">PID</text>
<path d="M730 380H1110" stroke="#94A3B8" stroke-width="3" stroke-dasharray="12 9"/>
<path d="M730 520C790 520 800 330 850 325S910 395 950 385S1010 372 1110 380" fill="none" stroke="#22D3EE" stroke-width="5"/>`,
  gpio: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><rect x="740" y="190" width="130" height="260" rx="12"/><path d="M870 250H930M970 250H1040V290M1040 340V400M1010 400H1070M870 390H960V400M960 450V465M935 465H985"/><rect x="930" y="238" width="40" height="24" rx="4"/><rect x="948" y="400" width="24" height="50" rx="4"/><path d="M712 230H740M712 280H740M712 330H740M712 380H740"/></g>
<path d="M1020 290H1060L1040 330Z" fill="#FB7185" stroke="#FFFFFF" stroke-width="3"/><path d="M1020 334H1060" stroke="#FFFFFF" stroke-width="4"/><g stroke="#FB7185" stroke-width="4"><path d="M1068 300l26 -22M1068 318l26 -22"/></g>
<circle cx="870" cy="250" r="7" fill="#22D3EE"/><circle cx="870" cy="390" r="7" fill="#FBBF24"/><text x="805" y="330" font-family="DejaVu Sans Mono, monospace" font-size="28" font-weight="700" fill="#FFFFFF" text-anchor="middle">MCU</text>
<path d="M740 530H800V495H880V530H960V495H1040V530H1100" fill="none" stroke="#22D3EE" stroke-width="4"/>`,
  inductor: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M740 230H800M1050 230H1100"/><path d="M800 230q25-50 50 0q25-50 50 0q25-50 50 0q25-50 50 0q25-50 50 0" stroke-linecap="round"/><path d="M800 160H1050M800 172H1050"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 360H1110M720 440H1110M720 520H1110M817 330V540M915 330V540M1012 330V540"/></g>
<path d="M730 360L920 372C960 376 980 400 1000 440S1050 520 1100 530" fill="none" stroke="#22D3EE" stroke-width="5"/>
<path d="M730 520C790 420 830 395 900 388S1040 384 1100 384" fill="none" stroke="#FBBF24" stroke-width="4"/>`,
  tempsensor: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M760 140V170M760 250V280M760 360V390H840M760 280H840"/><rect x="745" y="170" width="30" height="80" rx="5"/><rect x="745" y="280" width="30" height="80" rx="5" stroke="#FB7185"/><path d="M730 370L790 270" stroke="#FB7185"/><rect x="900" y="160" width="40" height="190" rx="20"/><circle cx="920" cy="370" r="30"/><path d="M920 340V220" stroke="#FB7185" stroke-width="10"/><rect x="990" y="190" width="100" height="90" rx="10"/><path d="M1040 150V190M1090 235H1120M1040 280V320"/></g>
<text x="1040" y="244" font-family="DejaVu Sans Mono, monospace" font-size="22" font-weight="700" fill="#FBBF24" text-anchor="middle">LM35</text>
<g stroke="#1E293B" stroke-width="2"><path d="M720 440H1110M720 500H1110M720 560H1110M817 420V570M915 420V570M1012 420V570"/></g>
<path d="M730 430C800 440 850 520 920 545S1050 560 1100 562" fill="none" stroke="#22D3EE" stroke-width="5"/><path d="M730 560L1100 450" fill="none" stroke="#FBBF24" stroke-width="4"/>`,
  relay: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M740 150H800M740 290H800M800 130V310"/><rect x="800" y="150" width="70" height="140" rx="6"/><path d="M800 290L870 150"/><path d="M870 220H950" stroke-dasharray="10 8"/><path d="M960 250L1060 190M1060 190H1100M1060 280H1100M920 250H960"/></g>
<g fill="#FFFFFF"><circle cx="960" cy="250" r="8"/><circle cx="1066" cy="190" r="8"/><circle cx="1066" cy="280" r="8"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 380H1110M720 460H1110M720 540H1110M817 350V560M915 350V560M1012 350V560"/></g>
<path d="M730 540C770 430 820 410 900 405H930C950 470 975 520 1000 540H1100" fill="none" stroke="#22D3EE" stroke-width="5"/>
<path d="M730 540H930V370H960V520H1100" fill="none" stroke="#FBBF24" stroke-width="4"/>`,
  mosfet: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M750 290H830V180"/><path d="M852 172V204M852 224V256M852 276V308" stroke-width="7"/><path d="M852 188H930V130M852 292H930V350M852 240H930V292"/></g>
<path d="M856 240l22 -11v22z" fill="#FFFFFF"/><circle cx="930" cy="292" r="7" fill="#FFFFFF"/>
<g font-family="DejaVu Sans Mono, monospace" font-size="30" font-weight="700" fill="#FB7185"><text x="752" y="275">G</text><text x="948" y="150">D</text><text x="948" y="350">S</text></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 400H1110M720 470H1110M720 540H1110M817 380V560M915 380V560M1012 380V560"/></g>
<g fill="none" stroke-width="3"><path d="M730 540Q750 500 775 498H1100" stroke="#475569"/><path d="M730 540Q760 450 800 446H1100" stroke="#22D3EE" stroke-width="5"/><path d="M730 540Q770 405 830 400H1100" stroke="#64748B"/></g>
<path d="M730 380L1100 540" fill="none" stroke="#F472B6" stroke-width="4" stroke-dasharray="12 8"/><circle cx="883" cy="446" r="11" fill="#FBBF24"/>`,
  ceamp: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M760 140H1080M960 140V165M960 225V250L920 275M920 325L960 350V365M960 425V450M760 450H1080M920 260V340M860 300H920M960 255H1040"/><rect x="945" y="165" width="30" height="60" rx="5"/><rect x="945" y="365" width="30" height="60" rx="5"/><path d="M1020 390H1060M1020 404H1060M1040 390V350H960M1040 404V450"/></g>
<path d="M960 350l-16 -2l8 -12z" fill="#FFFFFF"/>
<path d="M740 300q15 -22 30 0t30 0q15 -22 30 0" fill="none" stroke="#FBBF24" stroke-width="4"/>
<path d="M730 520C760 520 770 478 800 478C830 478 840 540 870 548H920C950 540 960 478 990 478C1020 478 1030 540 1060 548H1100" fill="none" stroke="#22D3EE" stroke-width="5"/>`,
  csamp: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M760 140H1080M960 140V165M960 225V250H930M930 330H960V365M960 425V450M760 450H1080M860 290H915M960 255H1040"/><path d="M915 255V325" stroke-width="7"/><path d="M930 245V265M930 280V300M930 315V335" stroke-width="7"/><path d="M930 290H960V330"/><rect x="945" y="165" width="30" height="60" rx="5"/><rect x="945" y="365" width="30" height="60" rx="5"/></g>
<path d="M740 300q15 -22 30 0t30 0q15 -22 30 0" fill="none" stroke="#FBBF24" stroke-width="4"/>
<path d="M730 520C760 520 775 470 800 470C825 470 840 540 870 546H920C950 540 965 470 990 470C1015 470 1030 540 1060 546H1100" fill="none" stroke="#22D3EE" stroke-width="5"/>`,
  pushpull: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M760 130H1090M760 470H1090M960 130V215L920 240M920 360L960 385V470M920 220V260M920 340V380M960 265L920 240M960 335L920 360M960 265V335M960 300H1060V330M1060 390V420M1040 420H1080M840 240H920M840 360H920M840 240V360"/><rect x="1045" y="330" width="30" height="60" rx="5"/></g>
<path d="M740 520H860C880 520 885 480 905 480H940C960 480 965 560 985 560H1020C1040 560 1045 520 1065 520H1100" fill="none" stroke="#F472B6" stroke-width="5"/>`,
  battery: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><rect x="770" y="160" width="250" height="120" rx="12"/><rect x="1020" y="196" width="22" height="48" rx="4"/></g><rect x="786" y="176" width="70" height="88" rx="6" fill="#34D399"/><rect x="864" y="176" width="70" height="88" rx="6" fill="#34D399"/><rect x="942" y="176" width="62" height="88" rx="6" fill="#34D399" opacity="0.35"/>
<g stroke="#1E293B" stroke-width="2"><path d="M740 340H1110M740 440H1110M740 540H1110M832 320V550M925 320V550M1017 320V550"/></g>
<path d="M740 500L760 495C800 430 830 420 925 395L960 380H1110" fill="none" stroke="#F472B6" stroke-width="5"/>
<path d="M740 535H760V420H960C1000 470 1040 515 1090 528L1090 545H1110" fill="none" stroke="#22D3EE" stroke-width="5"/>`,
  inverter: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M760 120H1090M760 330H1090M840 120V330M1010 120V330M840 225H880M970 225H1010"/><rect x="822" y="145" width="36" height="46" rx="6"/><rect x="822" y="260" width="36" height="46" rx="6"/><rect x="992" y="145" width="36" height="46" rx="6"/><rect x="992" y="260" width="36" height="46" rx="6"/><rect x="880" y="210" width="90" height="30" rx="5"/></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 470H1110M817 380V560M915 380V560M1012 380V560"/></g>
<path d="M720 470H760V410H880V470H915V470H950V530H1070V470H1110" fill="none" stroke="#FBBF24" stroke-width="4"/>
<path d="M720 470C760 470 780 400 817 400S880 470 915 470S980 540 1012 540S1080 470 1110 470" fill="none" stroke="#F472B6" stroke-width="5"/>`,
  bldc: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><circle cx="915" cy="230" r="105"/><circle cx="915" cy="230" r="14"/><path d="M915 216V150M903 237L846 270M927 237L984 270"/></g>
<rect x="885" y="128" width="30" height="20" rx="4" fill="#E11D48"/><rect x="915" y="128" width="30" height="20" rx="4" fill="#3B82F6"/>
<path d="M720 430H760L790 390H850L880 430H920L950 470H1010L1040 430H1110" fill="none" stroke="#FBBF24" stroke-width="4"/>
<path d="M720 500H780V470H860V500H940V470H1020V500H1110" fill="none" stroke="#22D3EE" stroke-width="4"/>
<path d="M720 545H740V515H820V545H900V515H980V545H1060V515H1110" fill="none" stroke="#F472B6" stroke-width="4"/>`,
  scr: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M915 110V180M915 236V330M925 242L970 287H1050"/><path d="M880 180H950L915 234Z" fill="#FFFFFF" fill-opacity="0.12"/><path d="M878 236H952" stroke-width="6"/></g>
<g font-family="DejaVu Sans Mono, monospace" font-size="30" font-weight="700" fill="#FB7185"><text x="935" y="130">A</text><text x="935" y="330">K</text><text x="1062" y="298">G</text></g>
<g stroke="#1E293B" stroke-width="2"><path d="M720 470H1110M817 380V560M915 380V560M1012 380V560"/></g>
<path d="M720 470C745 430 770 395 800 390S860 430 915 470S990 540 1012 550S1080 500 1110 470" fill="none" stroke="#FBBF24" stroke-width="3" stroke-opacity="0.5"/>
<path d="M720 470H785V398C800 388 830 395 860 425S900 465 915 470H1110" fill="none" stroke="#22D3EE" stroke-width="5"/>
<rect x="781" y="530" width="8" height="30" fill="#F472B6"/>`,
  generic: `<g stroke="#1E293B" stroke-width="2"><path d="M720 200H1110M720 300H1110M720 400H1110M720 500H1110M817 150V540M915 150V540M1012 150V540"/></g>
<path d="M720 340C760 200 800 200 840 340S920 480 960 340S1040 200 1080 340L1110 380" fill="none" stroke="#22D3EE" stroke-width="5"/>
<path d="M720 470H790V420H880V470H960V420H1040V470H1110" fill="none" stroke="#FBBF24" stroke-width="4"/>`,
};

const chip = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s / 64})"><rect x="4" y="4" width="56" height="56" rx="12" fill="#FFFFFF"/>${[20, 29, 38, 47].map((v) => `<path d="M6 ${v}H14M50 ${v}H58" stroke="#E11D48" stroke-width="4" stroke-linecap="round"/>`).join('')}<rect x="14" y="10" width="36" height="46" rx="5" fill="#E11D48"/><path d="M28 10a4 4 0 0 0 8 0" fill="#FFFFFF"/><path d="M24 24H40L24 44H40" fill="none" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></g>`;

function svgFor(fm) {
  const bg = colorOf(fm.category);
  const grid = Array.from({ length: 8 }, (_, i) => `M0 ${75 * (i + 1)}H1200`).join('') + Array.from({ length: 15 }, (_, i) => `M${75 * (i + 1)} 0V675`).join('');
  const parts = [
    `<rect width="1200" height="675" fill="${bg}"/>`,
    `<path d="${grid}" stroke="#FFFFFF" stroke-opacity="0.08"/>`,
    chip(64, 56, 44),
    text(F.bold, 'ZentaCircuits', 28, 122, 88, '#FFFFFF'),
    text(F.semi, (fm.kicker || nameOf(fm.category)).toUpperCase(), 22, 64, 250, '#FFFFFF', 590),
    text(F.bold, fm.line1, 72, 64, 335, '#FFFFFF', 600),
    text(F.med, fm.line2a || '', 36, 64, 395, '#FFFFFF', 600),
    text(F.med, fm.line2b || '', 36, 64, 440, '#FFFFFF', 600),
    fm.simulator ? `<rect x="64" y="530" width="280" height="56" rx="28" fill="#FFFFFF"/>${text(F.semi, 'Live simulator inside', 22, 89, 566, bg)}` : '',
    `<rect x="690" y="110" width="450" height="455" rx="22" fill="#0B1320"/>`,
    ART[fm.art] || ART.generic,
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="1200" height="675">${parts.join('')}</svg>`;
}

// Tiny frontmatter reader for the fields we need.
const fmOf = (src) => {
  const m = src.match(/^---\n([\s\S]*?)\n---/); const y = m ? m[1] : '';
  const get = (k) => (y.match(new RegExp(`^\\s*${k}:\\s*['"]?(.*?)['"]?\\s*$`, 'm')) || [])[1];
  const block = (y.match(/featured:\n((?:\s{2,}.*\n?)+)/) || [])[1] || '';
  const fget = (k) => (block.match(new RegExp(`${k}:\\s*['"]?(.*?)['"]?\\s*$`, 'm')) || [])[1] || '';
  const line2 = fget('line2');
  const words = line2.split(' '); const half = Math.ceil(words.length / 2);
  return { category: get('category'), simulator: get('simulator'), kicker: fget('kicker'), line1: fget('line1'), line2a: words.slice(0, half).join(' '), line2b: words.slice(half).join(' '), art: fget('art') || 'generic' };
};

const files = [];
const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : /\.mdx?$/.test(f) && files.push(p); });
walk(join(root, 'src/content/articles'));
const out = join(root, 'public/images/featured'); mkdirSync(out, { recursive: true });
for (const f of files) {
  const fm = fmOf(readFileSync(f, 'utf8'));
  const svg = svgFor(fm);
  const name = basename(f).replace(/\.mdx?$/, '');
  writeFileSync(join(out, `${name}.svg`), svg);
  await sharp(Buffer.from(svg)).webp({ quality: 86 }).toFile(join(out, `${name}.webp`));
}
console.log(`Featured images: ${files.length} built.`);

// Static WebP copies of article figures, so Google Images can index them.
const figDir = join(root, 'public/images/figures');
if (existsSync(figDir)) {
  const svgs = readdirSync(figDir).filter((f) => f.endsWith('.svg'));
  for (const f of svgs) await sharp(join(figDir, f), { density: 144 }).webp({ quality: 88 }).toFile(join(figDir, f.replace(/\.svg$/, '.webp')));
  console.log(`Figures: ${svgs.length} exported to WebP.`);
}

// Share images for the Free Tools pages (owner's request, 17 Dec 2026): a 1200 x 630 PNG per tool in
// public/images/tools/, used as og:image so a link pasted into WhatsApp, LinkedIn or X shows a picture and title.
// Built from src/data/tools.ts: group colour, kicker, the tool name, its subtitle and its menu icon drawn large.
{
  const toolsSrc = readFileSync(join(root, 'src/data/tools.ts'), 'utf8');
  const head = toolsSrc.indexOf('export const TOOLS'), end = toolsSrc.indexOf('];', head);
  const body = toolsSrc.slice(head, end);
  const field = (blk, k) => (blk.match(new RegExp(`\\b${k}: '((?:[^'\\\\]|\\\\.)*)'`)) || [])[1]?.replace(/\\'/g, "'") || '';
  const blocks = body.split(/\n\s*\{ slug: /).slice(1).map((b) => "slug: " + b);
  const GC = { simulators: '#0F766E', solvers: '#1D4ED8', downloads: '#BE123C', practice: '#6D28D9' };
  const KICK = { simulators: 'Free simulator', solvers: 'Free online solver', downloads: 'Free download', practice: 'Free practice' };
  const wrap = (font, str, size, maxW) => {
    const words = str.split(' '), lines = [''];
    for (const w of words) { const t = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${w}` : w; if (font.getAdvanceWidth(t, size) > maxW && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = t; }
    return lines;
  };
  const tout = join(root, 'public/images/tools'); mkdirSync(tout, { recursive: true });
  let nT = 0;
  for (const b of blocks) {
    const t = { slug: field(b, 'slug'), name: field(b, 'name'), sub: field(b, 'sub'), group: field(b, 'group'), icon: field(b, 'icon'), fmt: field(b, 'fmt') };
    if (!t.slug || !t.name) continue;
    const bg = GC[t.group] || '#E11D48';
    let size = 70, lines = wrap(F.bold, t.name, size, 600);
    while (lines.length > 2 && size > 54) { size -= 4; lines = wrap(F.bold, t.name, size, 600); }
    if (lines.length > 2) { size = Math.min(size, 54); lines = wrap(F.bold, t.name, size, 600); }
    const lh = size * 1.12, y0 = lines.length > 2 ? 270 : 300;
    const grid = Array.from({ length: 8 }, (_, i) => `M0 ${75 * (i + 1)}H1200`).join('') + Array.from({ length: 15 }, (_, i) => `M${75 * (i + 1)} 0V630`).join('');
    const pill = t.fmt ? `Free ${t.fmt.replace('+', ' and ')} download` : t.group === 'practice' ? 'Answers included' : 'Runs in your browser';
    const subY = y0 + (lines.length - 1) * lh + (lines.length > 2 ? 54 : 62);
    const parts = [
      `<rect width="1200" height="630" fill="${bg}"/>`,
      `<path d="${grid}" stroke="#FFFFFF" stroke-opacity="0.08"/>`,
      chip(64, 52, 44),
      text(F.bold, 'ZentaCircuits', 28, 122, 84, '#FFFFFF'),
      text(F.semi, (KICK[t.group] || 'Free tool').toUpperCase(), 22, 64, 210, '#FFFFFF', 600),
      ...lines.map((l, i) => text(F.bold, l, size, 64, y0 + i * lh, '#FFFFFF', 610)),
      text(F.med, t.sub, 32, 64, subY, '#FFFFFF', 600),
      `<rect x="64" y="500" width="${Math.round(F.semi.getAdvanceWidth(pill, 22)) + 52}" height="56" rx="28" fill="#FFFFFF"/>${text(F.semi, pill, 22, 90, 536, bg)}`,
      `<rect x="740" y="95" width="400" height="440" rx="24" fill="#0B1320"/>`,
      `<g transform="translate(790 165) scale(12.5)"><path d="${t.icon}" fill="none" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></g>`,
      `<rect x="740" y="95" width="400" height="440" rx="24" fill="none" stroke="#FFFFFF" stroke-opacity="0.12"/>`,
    ];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">${parts.join('')}</svg>`;
    await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true }).toFile(join(tout, `${t.slug}.png`));
    nT++;
  }
  console.log(`Tool share images: ${nT} built.`);
}

// Share and featured images for the design walkthroughs (docs/DESIGNS-GUIDE.md): a 1200 x 630 PNG per design in
// public/images/designs/, used at the top of the page and as og:image. Built from each design's frontmatter.
{
  const GC = { 'power-supplies': '#1D4ED8', protection: '#0F766E', 'motors-and-loads': '#C2410C', 'sensors-and-signals': '#6D28D9' };
  const ddir = join(root, 'src/content/designs'), dout = join(root, 'public/images/designs');
  const dfiles = [];
  if (existsSync(ddir)) { const walkD = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); statSync(p).isDirectory() ? walkD(p) : /\.mdx?$/.test(f) && dfiles.push(p); }); walkD(ddir); }
  mkdirSync(dout, { recursive: true });
  for (const f of dfiles) {
    const y = (readFileSync(f, 'utf8').match(/^---\n([\s\S]*?)\n---/) || [])[1] || '';
    const g = (k) => (y.match(new RegExp(`^${k}:\\s*['"]?(.*?)['"]?\\s*$`, 'm')) || [])[1] || '';
    const blk = (y.match(/featured:\n((?:\s{2,}.*\n?)+)/) || [])[1] || '';
    const fg = (k) => (blk.match(new RegExp(`${k}:\\s*['"]?(.*?)['"]?\\s*$`, 'm')) || [])[1] || '';
    const bg = GC[g('group')] || '#0F766E';
    const l1 = fg('line1'), l2 = fg('line2'), icon = fg('icon');
    let size = 66; const words = l1.split(' '); let lines = [l1];
    const wrap1 = (sz) => { const out = ['']; for (const w of words) { const t2 = out[out.length - 1] ? `${out[out.length - 1]} ${w}` : w; if (F.bold.getAdvanceWidth(t2, sz) > 600 && out[out.length - 1]) out.push(w); else out[out.length - 1] = t2; } return out; };
    lines = wrap1(size); while (lines.length > 2 && size > 50) { size -= 4; lines = wrap1(size); }
    const grid = Array.from({ length: 8 }, (_, i) => `M0 ${75 * (i + 1)}H1200`).join('') + Array.from({ length: 15 }, (_, i) => `M${75 * (i + 1)} 0V630`).join('');
    const lh = size * 1.12, y0 = 300, subY = y0 + (lines.length - 1) * lh + 60;
    const pill = 'Spec, parts, lab, BOM, SPICE';
    const parts = [
      `<rect width="1200" height="630" fill="${bg}"/>`, `<path d="${grid}" stroke="#FFFFFF" stroke-opacity="0.08"/>`, chip(64, 52, 44),
      text(F.bold, 'ZentaCircuits', 28, 122, 84, '#FFFFFF'), text(F.semi, 'DESIGN WALKTHROUGH', 22, 64, 210, '#FFFFFF', 600),
      ...lines.map((l, i) => text(F.bold, l, size, 64, y0 + i * lh, '#FFFFFF', 610)), text(F.med, l2, 32, 64, subY, '#FFFFFF', 600),
      `<rect x="64" y="500" width="${Math.round(F.semi.getAdvanceWidth(pill, 22)) + 52}" height="56" rx="28" fill="#FFFFFF"/>${text(F.semi, pill, 22, 90, 536, bg)}`,
      `<rect x="740" y="95" width="400" height="440" rx="24" fill="#0B1320"/>`,
      `<g transform="translate(790 165) scale(12.5)"><path d="${icon}" fill="none" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></g>`,
    ];
    const svgD = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">${parts.join('')}</svg>`;
    await sharp(Buffer.from(svgD)).png({ compressionLevel: 9, palette: true }).toFile(join(dout, `${basename(f).replace(/\.mdx?$/, '')}.png`));
  }
  console.log(`Design images: ${dfiles.length} built.`);
}
