import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mapping = JSON.parse(fs.readFileSync(path.join(__dirname, 'image-mapping.json'), 'utf8'));

const FILES = [
  path.join(__dirname, '..', 'src', 'data', 'laptopsData.ts'),
  path.join(__dirname, '..', 'src', 'data', 'mockData.ts'),
];

for (const file of FILES) {
  let content = fs.readFileSync(file, 'utf8');
  let changes = 0;

  // Replace image: '...' entries — match both ' and " quotes
  content = content.replace(/image:\s*['"]([^'"]+)['"]/g, (match, oldUrl) => {
    // Find which laptop ID this URL belongs to
    // We look at the ID in the entry by checking the surrounding context
    // Since we can't do lookbehind easily, we match by URL and find the right ID
    // by checking what IDs could match this URL
    return match; // will be replaced below
  });

  // Better approach: replace by finding id fields and then the subsequent image field
  // Split into entries and replace per entry
  const idRegex = /id:\s*['"]([^'"]+)['"]/g;
  let lastIndex = 0;
  const parts = [];
  let m;
  const positions = [];

  while ((m = idRegex.exec(content)) !== null) {
    positions.push({ id: m[1], idStart: m.index, idEnd: idRegex.lastIndex });
  }

  // For each found ID, find the next image: field and replace it
  for (let i = 0; i < positions.length; i++) {
    const { id, idEnd } = positions[i];
    const nextStart = positions[i + 1]?.idStart ?? content.length;
    const segment = content.substring(idEnd, nextStart);
    const newPath = mapping[id];

    if (newPath) {
      const updatedSegment = segment.replace(
        /image:\s*['"][^'"]*['"]/,
        `image: '${newPath}'`
      );
      if (updatedSegment !== segment) changes++;
      positions[i].replacement = { from: idEnd, to: nextStart, text: updatedSegment };
    }
  }

  // Apply replacements in reverse order so offsets don't shift
  const reps = positions.filter(p => p.replacement).map(p => p.replacement).reverse();
  for (const rep of reps) {
    content = content.substring(0, rep.from) + rep.text + content.substring(rep.to);
  }

  fs.writeFileSync(file, content, 'utf8');
  console.log(`Updated ${path.basename(file)}: ${changes} image paths replaced`);
}

console.log('\nDone! Data files updated with local image paths.');
