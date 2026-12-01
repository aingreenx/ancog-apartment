// Draws the app icons into public/icons and src/app from the logo (src/components/logo.tsx).
// Run after changing the logo: node scripts/make-icons.mjs
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const GREEN = "#14452F";
const CREAM = "#F9F9F6";
const TERRA = "#C05746";

// Keep in sync with LOGO_PATHS in src/components/logo.tsx.
const P = {
  roof: "M50 17 L84 46 Q86 48 83.5 50 L79 50 L50 26 L21 50 L16.5 50 Q14 48 16 46 Z",
  house: "M27 48 L50 29 L73 48 L73 79 Q73 83 69 83 L31 83 Q27 83 27 79 Z",
  door: "M44 83 L44 64 Q44 58 50 58 Q56 58 56 64 L56 83 Z",
  window: "M32 57 h7 v7 h-7 Z M61 57 h7 v7 h-7 Z",
};

// The house drawing, scaled around the centre (s = 1 fills the tile like the logo).
const house = (s, mono) => `
  <g transform="translate(50 50) scale(${s}) translate(-50 -50)">
    <path d="${P.house}" fill="${mono ?? CREAM}"/>
    <path d="${P.roof}" fill="${mono ?? TERRA}"/>
    ${mono ? "" : `<path d="${P.door}" fill="${GREEN}"/><path d="${P.window}" fill="${TERRA}" opacity="0.85"/>`}
  </g>`;

const svg = ({ rx, scale, bg = GREEN, mono }) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    ${bg ? `<rect width="100" height="100" rx="${rx}" fill="${bg}"/>` : ""}
    ${house(scale, mono)}
  </svg>`);

mkdirSync("public/icons", { recursive: true });
const out = (buf, size, file) =>
  sharp(buf, { density: 600 }).resize(size, size).png().toFile(file);

await Promise.all([
  // "any": the logo tile as is.
  out(svg({ rx: 26, scale: 1 }), 192, "public/icons/icon-192.png"),
  out(svg({ rx: 26, scale: 1 }), 512, "public/icons/icon-512.png"),
  // "maskable": full-bleed, house inside the 80% safe circle.
  out(svg({ rx: 0, scale: 0.78 }), 192, "public/icons/maskable-192.png"),
  out(svg({ rx: 0, scale: 0.78 }), 512, "public/icons/maskable-512.png"),
  // iOS Home Screen (iOS rounds the corners itself).
  out(svg({ rx: 0, scale: 0.9 }), 180, "src/app/apple-icon.png"),
  // Android status-bar badge: white silhouette on transparent.
  out(svg({ bg: null, scale: 1.1, mono: "#FFFFFF" }), 96, "public/icons/badge-96.png"),
  // Browser tab.
  out(svg({ rx: 26, scale: 1 }), 32, "src/app/icon.png"),
]);
console.log("Icons written.");
