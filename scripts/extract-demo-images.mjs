// Einmaliges Hilfsskript: schneidet Beispielfotos aus den bereitgestellten Designentwürfen aus.
// Eingebrannte UI-Elemente (Badges, Herz-Icons) werden mit Nachbarpixeln überdeckt.
import sharp from 'sharp';
import path from 'node:path';
const SRC = process.argv[2];
const OUT = process.argv[3];
const f = (n) => path.join(SRC, n);
// [name, file, crop{left,top,width,height}, patches (absolute coords) [{x,y,w,h,from:'below'|'left'|'right'}], targetWidth]
const jobs = [
  ['hero-wandergruppe', 'e85413e7-image.png', { left: 600, top: 58, width: 848, height: 366 }, [], 1600],
  ['sonnenaufgang-wanderin', 'e85413e7-image.png', { left: 51, top: 686, width: 438, height: 177 }, [{ x: 66, y: 697, w: 118, h: 33, from: 'below' }, { x: 446, y: 695, w: 33, h: 30, from: 'left' }], 1000],
  ['weinverkostung', 'e85413e7-image.png', { left: 512, top: 686, width: 423, height: 177 }, [{ x: 528, y: 697, w: 96, h: 33, from: 'below' }, { x: 892, y: 695, w: 30, h: 30, from: 'left' }], 1000],
  ['keramik', 'e85413e7-image.png', { left: 958, top: 686, width: 439, height: 177 }, [{ x: 974, y: 697, w: 112, h: 33, from: 'below' }, { x: 1355, y: 695, w: 30, h: 30, from: 'left' }], 1000],
  ['kraeuterwanderung', '4c95fe57-image.png', { left: 41, top: 941, width: 346, height: 131 }, [{ x: 55, y: 948, w: 120, h: 32, from: 'below' }, { x: 352, y: 948, w: 30, h: 28, from: 'left' }], 900],
  ['sonnenaufgang-gruppe', 'f13d7841-image.png', { left: 62, top: 106, width: 834, height: 238 }, [{ x: 78, y: 117, w: 134, h: 38, from: 'below' }, { x: 845, y: 112, w: 44, h: 42, from: 'left' }], 1600],
  ['wein-kaese-alpe', 'cc73e69b-image.png', { left: 58, top: 1334, width: 204, height: 168 }, [{ x: 214, y: 1332, w: 44, h: 34, from: 'left' }], 700],
  ['berghuette', 'cc73e69b-image.png', { left: 281, top: 1334, width: 193, height: 168 }, [{ x: 424, y: 1332, w: 44, h: 34, from: 'left' }], 700],
  ['anstossen-abendsonne', 'cc73e69b-image.png', { left: 493, top: 1334, width: 195, height: 168 }, [{ x: 638, y: 1332, w: 44, h: 34, from: 'left' }], 700],
  ['gruppe-draussen', 'ccdfeb1d-image.png', { left: 0, top: 940, width: 538, height: 146 }, [], 1000],
  ['gastgeberin-kraeuter', 'ccdfeb1d-image.png', { left: 1133, top: 556, width: 292, height: 205 }, [], 700],
  ['wanderin-portrait', 'bbf8f8eb-image.png', { left: 560, top: 64, width: 381, height: 250 }, [], 900],
];
// Einfaches Inpainting: jedes Pixel im Rechteck wird aus den Randpixeln (links/rechts/oben/unten) interpoliert.
function inpaint(buf, width, ch, r) {
  const px = (x, y, c) => buf[(y * width + x) * ch + c];
  const x0 = r.x - 1, x1 = r.x + r.w, y0 = r.y - 1, y1 = r.y + r.h;
  for (let y = r.y; y < r.y + r.h; y++) {
    for (let x = r.x; x < r.x + r.w; x++) {
      const tx = (x - x0) / (x1 - x0), ty = (y - y0) / (y1 - y0);
      for (let c = 0; c < ch; c++) {
        const h = px(x0, y, c) * (1 - tx) + px(x1, y, c) * tx;
        const v = px(x, y0, c) * (1 - ty) + px(x, y1, c) * ty;
        buf[(y * width + x) * ch + c] = Math.round((h + v) / 2);
      }
    }
  }
}
for (const [name, file, crop, patches, tw] of jobs) {
  const { data, info } = await sharp(f(file)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  // Rand-Ring um jedes Rechteck vorher entrauschen, damit keine Streifen entstehen
  for (const p of patches) inpaint(data, info.width, info.channels, p);
  let img = sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } });
  if (patches.length) {
    // nur die Patch-Bereiche leicht weichzeichnen
    const blurred = await sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } }).blur(4).raw().toBuffer();
    for (const p of patches) for (let y = p.y - 2; y < p.y + p.h + 2; y++) for (let x = p.x - 2; x < p.x + p.w + 2; x++) for (let c = 0; c < info.channels; c++) { const i = (y * info.width + x) * info.channels + c; data[i] = blurred[i]; }
    img = sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } });
  }
  await img.extract(crop).resize({ width: tw, kernel: 'lanczos3' }).sharpen({ sigma: 0.6 }).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(OUT, name + '.jpg'));
  console.log('ok', name);
}
