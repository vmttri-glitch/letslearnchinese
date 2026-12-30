import { unzipSync, strFromU8 } from 'fflate';

const MAX_XML = 4 * 1024 * 1024;
const MAX_IMAGE = 3 * 1024 * 1024;

const decode = (s: string) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, '&');

/** The AI services can't open .pptx, so pull out the slide text and the largest pictures ourselves. */
export function readPptx(file: Uint8Array): { text: string; images: { data: string; mimeType: string }[] } {
  let budget = 40 * 1024 * 1024; // stop a zip bomb from filling memory
  const parts = unzipSync(file, {
    filter: (f) => {
      const slide = /^ppt\/(slides|notesSlides)\/[^/]+\.xml$/.test(f.name) && f.originalSize <= MAX_XML;
      const image = /^ppt\/media\/.+\.(png|jpe?g|webp)$/i.test(f.name) && f.originalSize > 20_000 && f.originalSize <= MAX_IMAGE;
      if ((!slide && !image) || f.originalSize > budget) return false;
      budget -= f.originalSize;
      return true;
    },
  });
  const order = (name: string) => Number(name.match(/(\d+)\.xml$/)?.[1] ?? 0);
  const slides = Object.keys(parts)
    .filter((n) => n.startsWith('ppt/slides/'))
    .sort((a, b) => order(a) - order(b))
    .map((name, i) => {
      const paragraphs = strFromU8(parts[name]).split('</a:p>');
      const lines = paragraphs.map((p) => [...p.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => decode(m[1])).join('')).filter((l) => l.trim());
      return `--- Slide ${i + 1} ---\n${lines.join('\n')}`;
    });
  const images = Object.keys(parts)
    .filter((n) => n.startsWith('ppt/media/'))
    .sort((a, b) => parts[b].length - parts[a].length)
    .slice(0, 4)
    .map((n) => ({
      data: Buffer.from(parts[n]).toString('base64'),
      mimeType: /png$/i.test(n) ? 'image/png' : /webp$/i.test(n) ? 'image/webp' : 'image/jpeg',
    }));
  return { text: slides.join('\n').slice(0, 30_000), images };
}
