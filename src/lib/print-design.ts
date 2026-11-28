export const layouts = {
  signature: "Signature", split: "Portrait panel", editorial: "Editorial",
  right: "Right aligned", center: "Centered", banner: "Banner",
} as const;
export const fonts = {
  clean: "Modern", bold: "Bold", classic: "Serif",
  typewriter: "Typewriter", narrow: "Condensed", soft: "Rounded",
} as const;
const darkInk = "#111827";
const lightInk = "#FFFFFF";

export const solidColors = {
  white: ["White", "#FFFFFF", darkInk, darkInk],
  ivory: ["Ivory", "#FFF6E5", darkInk, darkInk],
  sand: ["Sand", "#D7B587", darkInk, darkInk],
  slate: ["Slate", "#556379", lightInk, lightInk],
  charcoal: ["Charcoal", "#292D34", lightInk, lightInk],
  black: ["Black", "#111111", lightInk, lightInk],
  sky: ["Sky blue", "#BDE6FA", darkInk, darkInk],
  cobalt: ["Cobalt", "#214EE8", lightInk, lightInk],
  navy: ["Navy", "#102B56", lightInk, lightInk],
  mint: ["Mint", "#BCEBD7", darkInk, darkInk],
  emerald: ["Emerald", "#07743F", lightInk, lightInk],
  forest: ["Forest", "#174234", lightInk, lightInk],
  peach: ["Peach", "#FFD6BA", darkInk, darkInk],
  tangerine: ["Tangerine", "#FF9A43", darkInk, darkInk],
  coral: ["Coral", "#FA887B", darkInk, darkInk],
  crimson: ["Crimson", "#AE1839", lightInk, lightInk],
  blush: ["Blush", "#F8D2E6", darkInk, darkInk],
  lilac: ["Lilac", "#DFD2FA", darkInk, darkInk],
  plum: ["Plum", "#592E71", lightInk, lightInk],
  gold: ["Gold", "#F5CC63", darkInk, darkInk],
} as const;

export const pairedColors = {
  paper: ["Porcelain", "#F8F5ED", "#282038", "#5C496C"],
  midnight: ["Midnight", "#17182B", "#FFFFFF", "#C7B8FC"],
  lake: ["Lake", "#D8F0F7", "#113C44", "#225B68"],
  grove: ["Grove", "#DDECDC", "#163A2C", "#32634D"],
  sunset: ["Sunset", "#FCE1C9", "#632C20", "#A04732"],
  violet: ["Violet", "#E9DDFB", "#412355", "#684388"],
  ruby: ["Ruby", "#831B38", "#FFF7ED", "#FFD2D5"],
  ink: ["Ink", "#242321", "#FCF8EF", "#D9C3A3"],
  coast: ["Coast", "#E1F3EC", "#163D55", "#296858"],
  rosewood: ["Rosewood", "#FBE4EB", "#6C2243", "#783258"],
  saffron: ["Saffron", "#FFF0C2", "#603606", "#74441A"],
  indigo: ["Indigo", "#E3E8FF", "#22285D", "#45427E"],
  spruce: ["Spruce", "#15392F", "#F0FCEB", "#BFE6AB"],
  oxford: ["Oxford", "#152A49", "#FFFFFF", "#A8D8FF"],
} as const;
export const palettes = { ...solidColors, ...pairedColors };

export const patterns = { plain: "Solid", grids: "Grid", dots: "Dots", rays: "Diagonal", arcs: "Orbits", lines: "Waves" } as const;
export const printBucket = "order-print-assets";
export const maxImageBytes = 2_000_000;
export const uuidPattern = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
export type PrintDesign = {
  name: string; role: string; company: string;
  layout: keyof typeof layouts; font: keyof typeof fonts;
  palette: keyof typeof palettes; pattern: keyof typeof patterns;
};
export const defaultStyle = { layout: "signature", font: "clean", palette: "midnight", pattern: "plain" } as const;
export type PrintSubmission = {
  order_id: string; design: PrintDesign; photo_path: string | null; logo_path: string | null; updated_at: string;
};
export const submissionFields = "order_id,design,photo_path,logo_path,updated_at";

export function parseDesign(value: unknown): PrintDesign | null {
  if (!value || typeof value !== "object") return null;
  const { name, role, company, layout, font, palette, pattern } = value as PrintDesign;
  if ([name, role, company].some((item) => typeof item !== "string" || item.length > 80 || /[\x00-\x1f\x7f]/.test(item))
    || !name.trim() || typeof layout !== "string" || !Object.hasOwn(layouts, layout)
    || typeof font !== "string" || !Object.hasOwn(fonts, font)
    || typeof palette !== "string" || !Object.hasOwn(palettes, palette)
    || typeof pattern !== "string" || !Object.hasOwn(patterns, pattern)) return null;
  return { name: name.trim(), role: role.trim(), company: company.trim(), layout, font, palette, pattern };
}

export function svgSource(svg: string) {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

export function readPrintImage(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("The image could not be read."));
    reader.readAsDataURL(blob);
  });
}

type Area = readonly [number, number, number, number];
const positions: Record<PrintDesign["layout"], { x: number; y: number; width: number; align: string; photo: Area; logo: Area }> = {
  signature: { x: 6, y: 33, width: 73, align: "start", photo: [6, 5, 15, 15], logo: [65, 5, 14, 13] },
  split: { x: 6, y: 30, width: 46, align: "start", photo: [56, 3, 26.6, 47.98], logo: [6, 5, 15, 13] },
  editorial: { x: 6, y: 18, width: 48, align: "start", photo: [59, 5, 20, 23], logo: [6, 37, 15, 12] },
  right: { x: 79, y: 33, width: 67, align: "end", photo: [64, 5, 15, 15], logo: [6, 5, 14, 13] },
  center: { x: 42.8, y: 34, width: 73, align: "middle", photo: [35.3, 5, 15, 15], logo: [65, 5, 14, 13] },
  banner: { x: 6, y: 17, width: 73, align: "start", photo: [63, 31, 16, 17], logo: [6, 36, 15, 12] },
};
const typefaces: Record<PrintDesign["font"], readonly [string, number, number]> = {
  clean: ["Arial, sans-serif", 600, .63], bold: ["Arial, sans-serif", 900, .70],
  classic: ["Georgia, serif", 700, .65], typewriter: ["Courier New, monospace", 700, .64],
  narrow: ["Impact, sans-serif", 400, .60], soft: ["Trebuchet MS, sans-serif", 700, .67],
};
const motifs: Record<PrintDesign["pattern"], readonly [number, string]> = {
  plain: [10, ""],
  grids: [7, '<path d="M0 0H7M0 0V7"/>'],
  dots: [5, '<circle cx="2" cy="2" r=".35" fill="currentColor"/>'],
  rays: [6, '<path d="m-1 1 2-2m-1 7 6-6m-1 7 2-2"/>'],
  arcs: [14, '<circle cx="7" cy="7" r="2"/><circle cx="7" cy="7" r="4"/><circle cx="7" cy="7" r="6"/>'],
  lines: [12, '<path d="M0 2q3-3 6 0t6 0M0 8q3-3 6 0t6 0"/>'],
};

function xml(value: string) {
  return value.replace(/[&<>"']/g, (character) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[character] ?? "");
}

export function renderPrintFront(
  design: PrintDesign,
  { photo, logo, bleed = false, guides = false }: { photo?: string; logo?: string; bleed?: boolean; guides?: boolean } = {},
) {
  const [, background, foreground, detail] = palettes[design.palette];
  const position = positions[design.layout];
  const [family, weight, averageWidth] = typefaces[design.font];
  const [tile, motif] = motifs[design.pattern];
  const margin = bleed ? 3 : 0;
  const width = 85.6 + margin * 2;
  const height = 53.98 + margin * 2;
  const area = `x="${-margin}" y="${-margin}" width="${width}" height="${height}"`;

  function line(value: string, y: number, size: number, color: string, isName = false) {
    if (!value) return "";
    const units = Array.from(value).reduce((total, char) => total + (/^[MW@%#]$/.test(char) || char.codePointAt(0)! > 0x2e7f ? 1.02 : isName ? averageWidth : .62), 0);
    const fit = Math.min(size, position.width / Math.max(units, 1));
    return `<text x="${position.x}" y="${y}" fill="${color}" text-anchor="${position.align}" font-family="${isName ? family : "Arial, sans-serif"}" font-size="${fit}" font-weight="${isName ? weight : 500}">${xml(value)}</text>`;
  }

  function image(source: string | undefined, [x, y, w, h]: Area, kind: "portrait" | "logo") {
    if (!source || !/^data:image\/(png|jpeg|webp);base64,[a-z\d+/=]+$/i.test(source)) return "";
    const radius = kind === "portrait" && ["signature", "center"].includes(design.layout) ? w / 2 : 0;
    const box = `x="${x}" y="${y}" width="${w}" height="${h}"`;
    return `<clipPath id="${kind}"><rect ${box} rx="${radius}"/></clipPath><image ${box} clip-path="url(#${kind})" preserveAspectRatio="xMidYMid ${kind === "portrait" ? "slice" : "meet"}" href="${source}"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}mm" height="${height}mm" viewBox="${-margin} ${-margin} ${width} ${height}">
    <rect ${area} fill="${background}"/>
    <pattern id="texture" patternUnits="userSpaceOnUse" width="${tile}" height="${tile}" color="${detail}" stroke="${detail}" stroke-width=".24" fill="none">${motif}</pattern>
    <rect ${area} fill="url(#texture)" opacity=".22"/>
    ${design.layout === "banner" ? `<rect x="${-margin}" y="${-margin}" width="${width}" height="${28 + margin}" fill="${detail}" opacity=".12"/>` : ""}
    ${image(photo, position.photo, "portrait")}${image(logo, position.logo, "logo")}
    ${line(design.name, position.y, 7.4, foreground, true)}
    ${line(design.role, position.y + 6, 3.6, foreground)}
    ${line(design.company, position.y + 11.5, 3.5, detail)}
    ${guides ? '<rect width="85.6" height="53.98" fill="none" stroke="#FB7185" stroke-width=".35" stroke-dasharray="1.4 1"/><rect x="3" y="3" width="79.6" height="47.98" fill="none" stroke="#67E8F9" stroke-width=".3" stroke-dasharray="1.3 1"/>' : ""}
  </svg>`;
}
