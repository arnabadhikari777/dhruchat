/** Deterministic placeholder artwork (inline SVG data URIs) so mock media needs no network. */
const hue = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 11);

export function artUri(seed: string, label = '', w = 640, h = 420): string {
  const a = hue(seed), b = (a + 48) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${a} 55% 42%)"/><stop offset="1" stop-color="hsl(${b} 60% 28%)"/></linearGradient></defs>
<rect width="100%" height="100%" fill="url(#g)"/>
<circle cx="${w * 0.78}" cy="${h * 0.28}" r="${h * 0.16}" fill="rgba(255,255,255,.22)"/>
<path d="M0 ${h} L${w * 0.32} ${h * 0.5} L${w * 0.55} ${h * 0.78} L${w * 0.72} ${h * 0.58} L${w} ${h} Z" fill="rgba(0,0,0,.25)"/>
<text x="50%" y="52%" text-anchor="middle" font-family="sans-serif" font-size="${h * 0.09}" fill="rgba(255,255,255,.85)">${label.replace(/[<&]/g, '')}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const STORY_BACKGROUNDS = [
  'linear-gradient(160deg,#0f5c6e,#08242d)', 'linear-gradient(160deg,#f0a02e,#b3541e)',
  'linear-gradient(160deg,#6b3fa0,#2a1450)', 'linear-gradient(160deg,#1e8a5a,#0b3b2a)',
  'linear-gradient(160deg,#c2383b,#5b1015)',
];
