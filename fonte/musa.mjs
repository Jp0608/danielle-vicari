// A Musa: a escultura do hero e do fecho. Uso (da raiz do projeto): node fonte/musa.mjs
//
// Origem: "Dovizia (Plenty)", Florença, c. 1520–29, terracota vidrada. Cleveland Museum of Art, 1940.343,
// Open Access, licença CC0 (domínio público): https://www.clevelandart.org/art/1940.343
// A Dovizia é a figura da Fartura: a mulher com o cesto de frutas na cabeça e as uvas na mão. É o símbolo da casa,
// como a Justiça nos sites de advocacia.
//
// fonte/bruto/musa.png          a foto do museu, inteira
// fonte/bruto/musa-recorte.png  a mesma foto sem fundo (feita com o rembg, modelo isnet-general-use)
//
// O script corta da cesta até o quadril (as duas crianças do pé ficam de fora), aquece a terracota branca para a
// luz dourada do painel verde e grava public/img/musa.webp (e musa-560.webp, para o celular), a névoa dela
// (musa-nevoa.webp) e o src/styles/gerado.css (a névoa da primeira pintura e a proporção da figura).
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = join(AQUI, '..');
const IMG = join(RAIZ, 'public', 'img');
const CORTE = { left: 318, top: 158, width: 734, height: 912 }; // da borda da cesta ao quadril, no quadro do museu

const { data, info } = await sharp(join(AQUI, 'bruto', 'musa-recorte.png')).ensureAlpha().extract(CORTE).raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
for (let y = 0; y < H; y++) {
  // a luz vem do alto: em cima ela doura mais, embaixo a figura assenta no verde
  const t = y / H;
  const luz = 1.06 - t * 0.16;
  for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const l = (r * 0.3 + g * 0.59 + b * 0.11) / 255; // o quanto o ponto é claro: a luz dourada pega mais no claro
    const ouro = 0.55 + l * 0.45;
    data[i] = Math.max(0, Math.min(255, (r * 1.07 + 14 * ouro) * luz));
    data[i + 1] = Math.max(0, Math.min(255, (g * 0.99 + 6 * ouro) * luz));
    data[i + 2] = Math.max(0, Math.min(255, (b * 0.80 - 4) * luz)); // sem o teto em zero o número vira do avesso no Uint8
    // a borda do recorte recua meio ponto: nada de anel claro sobre o verde
    const a = data[i + 3] / 255;
    data[i + 3] = Math.round(Math.max(0, (a - 0.08) / 0.92) * 255);
  }
}
const png = await sharp(data, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
await sharp(png).webp({ quality: 86, alphaQuality: 100, effort: 6, smartSubsample: true }).toFile(join(IMG, 'musa.webp'));
await sharp(png).resize({ width: 560 }).webp({ quality: 84, alphaQuality: 100, effort: 6, smartSubsample: true }).toFile(join(IMG, 'musa-560.webp'));

// a névoa da primeira pintura: a figura minúscula e desfocada sobre o verde do painel (entra em mistura normal)
const pequena = await sharp(png).flatten({ background: '#323d24' }).resize({ width: 64 }).blur(3.6).webp({ quality: 50 }).toBuffer();
writeFileSync(join(RAIZ, 'src', 'styles', 'gerado.css'),
  `/* gerado por fonte/musa.mjs: a névoa da Musa (${pequena.length} bytes), para a primeira pintura, e a proporção da figura */\n` +
  `:root {\n  --hero-nevoa: url("data:image/webp;base64,${pequena.toString('base64')}");\n  --hero-foto-w: ${W};\n  --hero-foto-h: ${H};\n}\n`);
console.log(`musa: ${W}×${H}, névoa ${pequena.length} bytes`);
