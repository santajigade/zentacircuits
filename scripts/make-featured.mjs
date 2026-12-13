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
  captest: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><path d="M780 200V300M740 300H820M740 325H820M780 325V430"/><rect x="900" y="170" width="190" height="260" rx="22"/><rect x="930" y="200" width="130" height="70" rx="8"/></g>
<path d="M945 245H975M990 245H1045" stroke="#34D399" stroke-width="6"/><circle cx="995" cy="350" r="40" fill="none" stroke="#FBBF24" stroke-width="4"/><path d="M995 350L1020 325" stroke="#FBBF24" stroke-width="4"/>
<path d="M730 510Q800 420 880 400T1100 380" fill="none" stroke="#F472B6" stroke-width="4"/>`,
  pid: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><circle cx="770" cy="210" r="22"/><path d="M720 210H748M792 210H840M960 210H990M1080 210H1110M1095 210V290H770V232"/><rect x="840" y="175" width="120" height="70" rx="8"/><rect x="990" y="180" width="90" height="60" rx="8"/><path d="M732 196V204M728 200H736M778 262H786"/></g>
<text x="900" y="219" font-family="DejaVu Sans Mono, monospace" font-size="26" font-weight="700" fill="#FBBF24" text-anchor="middle">PID</text>
<path d="M730 380H1110" stroke="#94A3B8" stroke-width="3" stroke-dasharray="12 9"/>
<path d="M730 520C790 520 800 330 850 325S910 395 950 385S1010 372 1110 380" fill="none" stroke="#22D3EE" stroke-width="5"/>`,
  gpio: `<g fill="none" stroke="#FFFFFF" stroke-width="4"><rect x="740" y="190" width="130" height="260" rx="12"/><path d="M870 250H930M970 250H1040V290M1040 340V400M1010 400H1070M870 390H960V400M960 450V465M935 465H985"/><rect x="930" y="238" width="40" height="24" rx="4"/><rect x="948" y="400" width="24" height="50" rx="4"/><path d="M712 230H740M712 280H740M712 330H740M712 380H740"/></g>
<path d="M1020 290H1060L1040 330Z" fill="#FB7185" stroke="#FFFFFF" stroke-width="3"/><path d="M1020 334H1060" stroke="#FFFFFF" stroke-width="4"/><g stroke="#FB7185" stroke-width="4"><path d="M1068 300l26 -22M1068 318l26 -22"/></g>
<circle cx="870" cy="250" r="7" fill="#22D3EE"/><circle cx="870" cy="390" r="7" fill="#FBBF24"/><text x="805" y="330" font-family="DejaVu Sans Mono, monospace" font-size="28" font-weight="700" fill="#FFFFFF" text-anchor="middle">MCU</text>
<path d="M740 530H800V495H880V530H960V495H1040V530H1100" fill="none" stroke="#22D3EE" stroke-width="4"/>`,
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
