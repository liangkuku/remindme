/**
 * Generate extension icons using Sharp
 * Creates bell-shaped reminder icons in multiple sizes
 */
import sharp from 'sharp';
import { mkdir, writeFile } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const iconsDir = join(__dirname, '../public/icons');

// Icon sizes required by Chrome extension
const sizes = [16, 32, 48, 128];

// Create a bell icon SVG
function createBellSVG(size) {
  const scale = size / 128;
  const strokeWidth = Math.max(4, 8 * scale);
  
  return `<svg width="${size}" height="${size}" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:#6366f1;stop-opacity:1" />
        <stop offset="100%" style="stop-color:#4f46e5;stop-opacity:1" />
      </linearGradient>
      <linearGradient id="bell" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" style="stop-color:#ffffff;stop-opacity:1" />
        <stop offset="100%" style="stop-color:#e0e7ff;stop-opacity:1" />
      </linearGradient>
    </defs>
    <!-- Background circle -->
    <circle cx="64" cy="64" r="60" fill="url(#bg)"/>
    <!-- Bell body -->
    <path d="M64 24 C44 24, 32 40, 32 60 L32 76 L24 84 L24 92 L104 92 L104 84 L96 76 L96 60 C96 40, 84 24, 64 24 Z" 
          fill="url(#bell)" 
          stroke="#c7d2fe" 
          stroke-width="${strokeWidth}"/>
    <!-- Bell clapper -->
    <circle cx="64" cy="104" r="8" fill="url(#bell)" stroke="#c7d2fe" stroke-width="${strokeWidth * 0.75}"/>
    <!-- Bell top -->
    <circle cx="64" cy="24" r="6" fill="url(#bell)" stroke="#c7d2fe" stroke-width="${strokeWidth * 0.5}"/>
  </svg>`;
}

async function generateIcons() {
  await mkdir(iconsDir, { recursive: true });

  for (const size of sizes) {
    const svg = createBellSVG(size);
    const outputPath = join(iconsDir, `icon-${size}.png`);
    
    await sharp(Buffer.from(svg))
      .resize(size, size)
      .png()
      .toFile(outputPath);
    
    console.log(`Generated: icon-${size}.png`);
  }

  console.log('\nAll icons generated successfully!');
}

generateIcons().catch(console.error);
