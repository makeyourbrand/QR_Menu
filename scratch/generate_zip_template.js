import JSZip from 'jszip';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const zip = new JSZip();

// Tiny 1x1 transparent PNG file hex representation
const tinyPngBase64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const imageBuffer = Buffer.from(tinyPngBase64, 'base64');

// List of image filenames to match our demo menu items
const imageFilenames = [
  "margherita pizza.jpg",
  "spicy pepperoni pizza.jpg",
  "truffle mushroom pasta.jpg",
  "classic chicken alfredo.jpg",
  "classic caesar salad.jpg",
  "double cheese smash burger.jpg",
  "golden french fries.jpg",
  "rich chocolate fudge brownie.jpg",
  "virgin mojito.jpg"
];

// Add each image file to the ZIP
imageFilenames.forEach((filename) => {
  zip.file(filename, imageBuffer);
});

// Generate zip content and write to public folder
const outputPath = path.resolve(__dirname, '../client/public/menu_images_template.zip');

zip.generateAsync({ type: 'nodebuffer' })
  .then((content) => {
    fs.writeFileSync(outputPath, content);
    console.log(`Successfully generated image ZIP template at: ${outputPath}`);
  })
  .catch((err) => {
    console.error('Error generating zip:', err);
  });
