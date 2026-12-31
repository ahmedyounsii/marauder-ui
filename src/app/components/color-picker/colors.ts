// Hue from 0 to 360, saturation and brightness (value) from 0 to 100, opacity from 0 to 1
export type HsvColor = { h: number; s: number; v: number; a: number };

const HEX = /^#?([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i;
const NUMBER = String.raw`(\d*\.?\d+)`;
// rgb(1, 2, 3), rgba(1, 2, 3, 0.5), rgb(1 2 3 / 50%)
const RGB = new RegExp(
  String.raw`^rgba?\(\s*${NUMBER}[\s,]+${NUMBER}[\s,]+${NUMBER}(?:\s*[,/]\s*${NUMBER}(%?))?\s*\)$`,
  'i',
);

function toHsv(red: number, green: number, blue: number, a: number): HsvColor {
  const [r, g, b] = [red / 255, green / 255, blue / 255];
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  let h = 0;
  if (range) {
    if (max === r) h = ((g - b) / range + 6) % 6;
    else if (max === g) h = (b - r) / range + 2;
    else h = (r - g) / range + 4;
  }
  return { h: h * 60, s: max ? (range / max) * 100 : 0, v: max * 100, a };
}

// Color of "#1e90ff", "1e90ff", "#abc", "#1e90ff80", "rgb(30, 144, 255)"; null when it is none
export function parseColor(text: string | null | undefined): HsvColor | null {
  const clean = text?.trim() ?? '';
  const hex = HEX.exec(clean)?.[1];
  if (hex) {
    const full = hex.length < 6 ? [...hex].map((digit) => digit + digit).join('') : hex;
    const [r, g, b, a = 255] = full.match(/../g)!.map((byte) => parseInt(byte, 16));
    return toHsv(r, g, b, a / 255);
  }
  const rgb = RGB.exec(clean);
  if (!rgb) return null;
  const [r, g, b] = rgb.slice(1, 4).map(Number);
  const a = rgb[4] === undefined ? 1 : Number(rgb[4]) / (rgb[5] ? 100 : 1);
  if (Math.max(r, g, b) > 255 || a > 1) return null;
  return toHsv(r, g, b, a);
}

// "#1e90ff", or "#1e90ff80" when it is not opaque, unless alpha is false
export function toHexColor({ h, s, v, a }: HsvColor, alpha = true): string {
  const channel = (n: number) => {
    const k = (n + h / 60) % 6;
    return (v / 100) * (1 - (s / 100) * Math.max(0, Math.min(k, 4 - k, 1))) * 255;
  };
  const byte = (n: number) => Math.round(n).toString(16).padStart(2, '0');
  const opacity = byte(a * 255);
  return (
    '#' +
    [channel(5), channel(3), channel(1)].map(byte).join('') +
    (alpha && opacity !== 'ff' ? opacity : '')
  );
}
