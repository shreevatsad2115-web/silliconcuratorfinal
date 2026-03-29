import https from 'https';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, '..', 'public', 'images', 'laptops');
fs.mkdirSync(OUT_DIR, { recursive: true });

// ─── Brand color palettes for SVG fallback ────────────────────────────────────
const BRAND_STYLES = {
  Apple:   { bg: '#1d1d1f', bg2: '#2d2d2f', accent: '#f5f5f7', text: '#f5f5f7', sub: '#888' },
  Dell:    { bg: '#0076ce', bg2: '#004d8c', accent: '#fff',     text: '#fff',     sub: '#c8e6ff' },
  Asus:    { bg: '#00539B', bg2: '#003366', accent: '#fff',     text: '#fff',     sub: '#a8d0ff' },
  HP:      { bg: '#0096d6', bg2: '#006699', accent: '#fff',     text: '#fff',     sub: '#c0e8ff' },
  Lenovo:  { bg: '#e2231a', bg2: '#a81910', accent: '#fff',     text: '#fff',     sub: '#ffc0bc' },
  Acer:    { bg: '#83b82e', bg2: '#5a7f1e', accent: '#fff',     text: '#fff',     sub: '#d4f0a0' },
  MSI:     { bg: '#c02b2b', bg2: '#8a1e1e', accent: '#fff',     text: '#fff',     sub: '#ffc0c0' },
  Xiaomi:  { bg: '#ff6900', bg2: '#c04f00', accent: '#fff',     text: '#fff',     sub: '#ffd4a8' },
  Razer:   { bg: '#00c805', bg2: '#007c03', accent: '#fff',     text: '#fff',     sub: '#b0ffb2' },
  Realme:  { bg: '#ffd000', bg2: '#c09800', accent: '#1a1a1a',  text: '#1a1a1a',  sub: '#6a5a00' },
  default: { bg: '#1e1e2e', bg2: '#2e2e4e', accent: '#a78bfa',  text: '#e2e8f0',  sub: '#94a3b8' },
};

function makeSvg(brand, model, price) {
  const s = BRAND_STYLES[brand] || BRAND_STYLES.default;
  const shortModel = model.length > 28 ? model.substring(0, 25) + '...' : model;
  const priceStr = price ? `₹${Number(price).toLocaleString('en-IN')}` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:${s.bg};stop-opacity:1"/>
      <stop offset="100%" style="stop-color:${s.bg2};stop-opacity:1"/>
    </linearGradient>
    <linearGradient id="screen" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" style="stop-color:#2a2a3e;stop-opacity:1"/>
      <stop offset="100%" style="stop-color:#1a1a2e;stop-opacity:1"/>
    </linearGradient>
  </defs>

  <!-- Background -->
  <rect width="400" height="300" fill="url(#bg)" rx="12"/>

  <!-- Laptop body outline -->
  <rect x="80" y="60" width="240" height="155" rx="8" fill="#111" opacity="0.6"/>
  <!-- Screen -->
  <rect x="88" y="67" width="224" height="140" rx="5" fill="url(#screen)" opacity="0.9"/>
  <!-- Screen content - silicon curator style -->
  <rect x="96" y="75" width="208" height="124" rx="3" fill="#0f0f1a" opacity="0.8"/>
  <!-- Brand watermark on screen -->
  <text x="200" y="130" text-anchor="middle" fill="${s.accent}" opacity="0.15" font-family="system-ui,sans-serif" font-size="28" font-weight="900">${brand}</text>
  <text x="200" y="150" text-anchor="middle" fill="${s.accent}" opacity="0.1" font-family="system-ui,sans-serif" font-size="11">SILICON CURATOR</text>
  <!-- Screen glow lines -->
  <line x1="96" y1="85" x2="304" y2="85" stroke="${s.accent}" stroke-width="0.5" opacity="0.15"/>
  <line x1="96" y1="95" x2="270" y2="95" stroke="${s.accent}" stroke-width="0.5" opacity="0.1"/>
  <line x1="96" y1="105" x2="240" y2="105" stroke="${s.accent}" stroke-width="0.5" opacity="0.1"/>

  <!-- Hinge -->
  <rect x="80" y="213" width="240" height="5" rx="1" fill="#222" opacity="0.8"/>
  <!-- Base/keyboard -->
  <rect x="60" y="218" width="280" height="22" rx="4" fill="#1a1a1a" opacity="0.7"/>
  <!-- Trackpad -->
  <rect x="170" y="223" width="60" height="12" rx="3" fill="#2a2a2a" opacity="0.8"/>

  <!-- Brand label -->
  <text x="200" y="264" text-anchor="middle" fill="${s.text}" font-family="system-ui,-apple-system,sans-serif" font-size="17" font-weight="800" opacity="0.95">${brand}</text>

  <!-- Model name -->
  <text x="200" y="283" text-anchor="middle" fill="${s.sub}" font-family="system-ui,-apple-system,sans-serif" font-size="10" opacity="0.85">${shortModel}</text>

  ${priceStr ? `<text x="200" y="296" text-anchor="middle" fill="${s.accent}" font-family="system-ui,-apple-system,sans-serif" font-size="9" font-weight="600" opacity="0.7">${priceStr}</text>` : ''}
</svg>`;
}

// ─── Laptop image source mapping ───────────────────────────────────────────────
// For each laptop id: list of URLs to try (in order). First 200+image response wins.
const LAPTOP_SOURCES = {
  // ── Apple (CDN confirmed working) ──
  'macbook-air-m2': [
    'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/macbook-air-midnight-select-20220606?wid=452&hei=420&fmt=jpeg&qlt=95',
  ],
  'macbook-air-m3': [
    'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/macbook-air-starlight-select-20220606?wid=452&hei=420&fmt=jpeg&qlt=95',
    'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/macbook-air-midnight-select-20220606?wid=452&hei=420&fmt=jpeg&qlt=95',
  ],
  'macbook-pro-m3-14': [
    'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/mbp14-spacegray-select-202310?wid=452&hei=420&fmt=jpeg&qlt=95',
  ],
  'macbook-pro-m3-16': [
    'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/mbp16-spacegray-select-202310?wid=452&hei=420&fmt=jpeg&qlt=95',
    'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/mbp14-spacegray-select-202310?wid=452&hei=420&fmt=jpeg&qlt=95',
  ],
  // also used in mockData
  'macbook-pro-m3': [
    'https://store.storeimages.cdn-apple.com/4982/as-images.apple.com/is/mbp14-spacegray-select-202310?wid=452&hei=420&fmt=jpeg&qlt=95',
  ],
};

// ─── All laptop metadata (id → {brand, name, price}) ──────────────────────────
const ALL_LAPTOPS = [
  { id: 'acer-aspire-5-2024',        brand: 'Acer',    name: 'Acer Aspire 5 A515-58M',          price: 44999 },
  { id: 'lenovo-ideapad-slim5-amd',  brand: 'Lenovo',  name: 'Lenovo IdeaPad Slim 5 AMD',        price: 47999 },
  { id: 'hp-15s-intel',              brand: 'HP',      name: 'HP 15s Intel Core i5',             price: 49999 },
  { id: 'asus-vivobook-15-e1504',    brand: 'Asus',    name: 'ASUS VivoBook 15 E1504',           price: 38999 },
  { id: 'mi-notebook-14',            brand: 'Xiaomi',  name: 'Xiaomi Notebook Pro 14 2024',      price: 46999 },
  { id: 'hp-pavilion-gaming-15',     brand: 'HP',      name: 'HP Pavilion Gaming 15',            price: 74999 },
  { id: 'asus-tuf-gaming-a15',       brand: 'Asus',    name: 'ASUS TUF Gaming A15 FA507',        price: 79999 },
  { id: 'lenovo-loq-15irx9',         brand: 'Lenovo',  name: 'Lenovo LOQ 15 Intel',              price: 84999 },
  { id: 'dell-inspiron-16-plus',     brand: 'Dell',    name: 'Dell Inspiron 16 Plus 7630',       price: 89999 },
  { id: 'acer-swift-go-14',          brand: 'Acer',    name: 'Acer Swift Go 14 OLED',            price: 64999 },
  { id: 'asus-vivobook-pro-15-m6500',brand: 'Asus',    name: 'ASUS VivoBook Pro 15 OLED',        price: 82999 },
  { id: 'lenovo-ideapad-gaming-3',   brand: 'Lenovo',  name: 'Lenovo IdeaPad Gaming 3 15',       price: 67999 },
  { id: 'msi-modern-14',             brand: 'MSI',     name: 'MSI Modern 14 C12MO',              price: 57999 },
  { id: 'dell-xps-15-9530',          brand: 'Dell',    name: 'Dell XPS 15 9530',                 price: 149999 },
  { id: 'asus-rog-zephyrus-g14',     brand: 'Asus',    name: 'ASUS ROG Zephyrus G14 2024',       price: 119999 },
  { id: 'lenovo-thinkpad-x1-carbon', brand: 'Lenovo',  name: 'Lenovo ThinkPad X1 Carbon Gen 11', price: 134999 },
  { id: 'macbook-air-m2',            brand: 'Apple',   name: 'Apple MacBook Air M2',             price: 114900 },
  { id: 'macbook-air-m3',            brand: 'Apple',   name: 'Apple MacBook Air M3',             price: 134900 },
  { id: 'asus-rog-strix-g16',        brand: 'Asus',    name: 'ASUS ROG Strix G16 2024',          price: 139999 },
  { id: 'hp-spectre-x360-14',        brand: 'HP',      name: 'HP Spectre x360 14',               price: 129999 },
  { id: 'asus-zenbook-14-oled',      brand: 'Asus',    name: 'ASUS Zenbook 14 OLED',             price: 79999 },
  { id: 'lenovo-yoga-slim-7i',       brand: 'Lenovo',  name: 'Lenovo Yoga Slim 7i 14',           price: 94999 },
  { id: 'msi-raider-ge78-hx',        brand: 'MSI',     name: 'MSI Raider GE78 HX',               price: 149999 },
  { id: 'macbook-pro-m3-14',         brand: 'Apple',   name: 'MacBook Pro M3 14"',               price: 169900 },
  { id: 'macbook-pro-m3-16',         brand: 'Apple',   name: 'MacBook Pro M3 Max 16"',           price: 349900 },
  { id: 'dell-xps-17-9730',          brand: 'Dell',    name: 'Dell XPS 17 9730',                 price: 229999 },
  { id: 'asus-rog-zephyrus-duo-16',  brand: 'Asus',    name: 'ASUS ROG Zephyrus Duo 16',         price: 249999 },
  { id: 'razer-blade-15-2024',       brand: 'Razer',   name: 'Razer Blade 15 2024',              price: 249999 },
  { id: 'asus-tuf-gaming-f15',       brand: 'Asus',    name: 'ASUS TUF Gaming F15 FX507',        price: 69999 },
  { id: 'msi-thin-gf63',             brand: 'MSI',     name: 'MSI Thin GF63 12VE',               price: 62999 },
  { id: 'dell-g15-5530',             brand: 'Dell',    name: 'Dell G15 Gaming 5530',             price: 92999 },
  { id: 'hp-omen-16-2024',           brand: 'HP',      name: 'HP OMEN 16 2024',                  price: 119999 },
  { id: 'dell-precision-5570',       brand: 'Dell',    name: 'Dell Precision 5570',              price: 179999 },
  { id: 'asus-proart-studiobook-16', brand: 'Asus',    name: 'ASUS ProArt Studiobook 16',        price: 199999 },
  { id: 'lenovo-thinkpad-t14s-amd',  brand: 'Lenovo',  name: 'Lenovo ThinkPad T14s AMD G4',      price: 109999 },
  { id: 'realme-book-prime',         brand: 'Realme',  name: 'realme Book Prime',                price: 39999 },
  { id: 'asus-vivobook-go-15',       brand: 'Asus',    name: 'ASUS VivoBook Go 15 E1504G',       price: 35999 },
  { id: 'hp-laptop-15-fd',           brand: 'HP',      name: 'HP Laptop 15 Core i7 13th Gen',    price: 64999 },
  { id: 'acer-nitro-v-15',           brand: 'Acer',    name: 'Acer Nitro V 15',                  price: 57999 },
  // mockData IDs
  { id: 'dell-xps-15',               brand: 'Dell',    name: 'Dell XPS 15 9530',                 price: 149999 },
  { id: 'asus-rog-g14',              brand: 'Asus',    name: 'ASUS ROG Zephyrus G14',            price: 119999 },
  { id: 'lenovo-thinkpad-x1',        brand: 'Lenovo',  name: 'Lenovo ThinkPad X1 Carbon',        price: 134999 },
  { id: 'hp-pavilion-gaming',        brand: 'HP',      name: 'HP Pavilion Gaming 15',            price: 74999 },
  { id: 'dell-inspiron-15',          brand: 'Dell',    name: 'Dell Inspiron 15 3530',            price: 54999 },
  { id: 'acer-aspire-5',             brand: 'Acer',    name: 'Acer Aspire 5 A515',               price: 44999 },
  { id: 'lenovo-ideapad-slim5',      brand: 'Lenovo',  name: 'Lenovo IdeaPad Slim 5',            price: 47999 },
  { id: 'hp-15s',                    brand: 'HP',      name: 'HP 15s Intel Core i5',             price: 49999 },
  { id: 'dell-xps-15-code',          brand: 'Dell',    name: 'Dell XPS 15 9530',                 price: 149999 },
  { id: 'macbook-pro-m3',            brand: 'Apple',   name: 'MacBook Pro M3 14"',               price: 169900 },
  { id: 'asus-vivobook-pro',         brand: 'Asus',    name: 'ASUS VivoBook Pro 15',             price: 89999 },
];

// ─── Download helper ──────────────────────────────────────────────────────────
function downloadUrl(url, destPath) {
  return new Promise((resolve) => {
    const mod = url.startsWith('https') ? https : http;
    const req = mod.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/121',
        'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
      },
      timeout: 8000,
    }, (res) => {
      if (res.statusCode === 200 && res.headers['content-type']?.includes('image')) {
        const chunks = [];
        res.on('data', c => chunks.push(c));
        res.on('end', () => {
          fs.writeFileSync(destPath, Buffer.concat(chunks));
          resolve(true);
        });
        res.on('error', () => resolve(false));
      } else if ([301, 302, 303, 307].includes(res.statusCode) && res.headers.location) {
        // Follow redirect once
        downloadUrl(res.headers.location, destPath).then(resolve);
      } else {
        res.resume();
        resolve(false);
      }
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
  });
}

// ─── Main ──────────────────────────────────────────────────────────────────────
const results = {}; // id → filename

async function processLaptop(laptop) {
  const { id, brand, name, price } = laptop;

  // Check if already downloaded
  const jpgPath = path.join(OUT_DIR, `${id}.jpg`);
  const svgPath = path.join(OUT_DIR, `${id}.svg`);
  if (fs.existsSync(jpgPath)) {
    results[id] = `/images/laptops/${id}.jpg`;
    console.log(`  ✓ cached  [${id}]`);
    return;
  }
  if (fs.existsSync(svgPath)) {
    results[id] = `/images/laptops/${id}.svg`;
    console.log(`  ✓ cached  [${id}]`);
    return;
  }

  // Try URL sources
  const urls = LAPTOP_SOURCES[id] || [];
  for (const url of urls) {
    const ok = await downloadUrl(url, jpgPath);
    if (ok) {
      results[id] = `/images/laptops/${id}.jpg`;
      console.log(`  ✓ fetched [${id}] from ${url.substring(0, 60)}...`);
      return;
    }
  }

  // Fallback: generate SVG placeholder
  const svg = makeSvg(brand, name, price);
  fs.writeFileSync(svgPath, svg, 'utf8');
  results[id] = `/images/laptops/${id}.svg`;
  console.log(`  ~ svg     [${id}] ${brand}`);
}

async function main() {
  console.log(`\nDownloading ${ALL_LAPTOPS.length} laptop images to public/images/laptops/\n`);
  // Process in batches of 5 for speed
  for (let i = 0; i < ALL_LAPTOPS.length; i += 5) {
    const batch = ALL_LAPTOPS.slice(i, i + 5);
    await Promise.all(batch.map(processLaptop));
  }

  // Print mapping for data file updates
  console.log('\n=== IMAGE MAPPING ===');
  for (const [id, path] of Object.entries(results)) {
    console.log(`  '${id}': '${path}',`);
  }
  console.log('=== END MAPPING ===\n');

  // Write mapping file for the update script to use
  fs.writeFileSync(
    path.join(__dirname, 'image-mapping.json'),
    JSON.stringify(results, null, 2)
  );
  console.log(`Done! ${Object.keys(results).length} images ready.`);
}

main().catch(console.error);
