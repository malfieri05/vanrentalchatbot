import fs from "node:fs/promises";
import path from "node:path";
import QRCode from "qrcode";

const BOT_USERNAME = "CamperVanHelpBot";
const botUrl = `https://t.me/${BOT_USERNAME}`;

const outDir = path.resolve(process.cwd(), "print");
await fs.mkdir(outDir, { recursive: true });

const pngPath = path.join(outDir, "campervan-help-qr.png");
const svgPath = path.join(outDir, "campervan-help-qr.svg");

await QRCode.toFile(pngPath, botUrl, {
  type: "png",
  width: 1200,
  margin: 2,
  errorCorrectionLevel: "M",
  color: { dark: "#000000", light: "#ffffff" },
});

await QRCode.toFile(svgPath, botUrl, {
  type: "svg",
  margin: 2,
  errorCorrectionLevel: "M",
});

console.log(`QR encodes: ${botUrl}`);
console.log(`PNG (print): ${pngPath}`);
console.log(`SVG (vector): ${svgPath}`);
