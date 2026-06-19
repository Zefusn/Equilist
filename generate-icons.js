const sharp = require('sharp');
const path = require('path');

const SIZE = 81;
const INACTIVE = '#8E8E93';
const ACTIVE = '#007AFF';
const DIR = path.join(__dirname, 'static/tab');

// SVG icon definitions - clean vector paths, anti-aliased by sharp renderer
function homeIcon(color) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 81 81">
    <g fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <!-- Roof -->
      <path d="M15 38 L40.5 16 L66 38" fill="none"/>
      <!-- House body -->
      <rect x="22" y="36" width="37" height="30" rx="2" fill="none"/>
      <!-- Door -->
      <rect x="34" y="48" width="13" height="18" rx="1.5" fill="none"/>
    </g>
  </svg>`;
}

function listIcon(color) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 81 81">
    <g fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <!-- Document outline -->
      <rect x="18" y="12" width="45" height="57" rx="3"/>
      <!-- Lines -->
      <line x1="28" y1="28" x2="53" y2="28"/>
      <line x1="28" y1="40" x2="53" y2="40"/>
      <line x1="28" y1="52" x2="44" y2="52"/>
    </g>
  </svg>`;
}

function chartIcon(color) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 81 81">
    <g fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <!-- Axes -->
      <polyline points="18,62 18,18 63,18"/>
      <!-- Bar 1 -->
      <rect x="26" y="42" width="8" height="20" rx="1.5" fill="${color}" stroke="none"/>
      <!-- Bar 2 -->
      <rect x="38" y="30" width="8" height="32" rx="1.5" fill="${color}" stroke="none"/>
      <!-- Bar 3 -->
      <rect x="50" y="22" width="8" height="40" rx="1.5" fill="${color}" stroke="none"/>
    </g>
  </svg>`;
}

function settingsIcon(color) {
  // 标准8齿齿轮 - 使用极坐标生成
  const cx = 40.5, cy = 40.5;
  const outerR = 26, innerR = 20, holeR = 9;
  const teeth = 8;
  const toothAngle = Math.PI / teeth; // 每个齿的角度宽度

  let path = '';
  for (let i = 0; i < teeth; i++) {
    const startAngle = (i * 2 * Math.PI) / teeth - Math.PI / 2;
    // 齿根起点
    const a1 = startAngle - toothAngle * 0.4;
    // 齿顶起点
    const a2 = startAngle - toothAngle * 0.25;
    // 齿顶终点
    const a3 = startAngle + toothAngle * 0.25;
    // 齿根终点
    const a4 = startAngle + toothAngle * 0.4;

    const p = (r, a) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;

    if (i === 0) {
      path += `M${p(innerR, a1)} `;
    }
    path += `L${p(outerR, a2)} L${p(outerR, a3)} L${p(innerR, a4)} `;
    // 连接到下一个齿根
    const nextA1 = ((i + 1) * 2 * Math.PI) / teeth - Math.PI / 2 - toothAngle * 0.4;
    path += `L${p(innerR, nextA1)} `;
  }
  path += 'Z';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 81 81">
    <g fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      <path d="${path}"/>
      <circle cx="${cx}" cy="${cy}" r="${holeR}"/>
    </g>
  </svg>`;
}

async function generate() {
  const icons = [
    { name: 'home', fn: homeIcon },
    { name: 'list', fn: listIcon },
    { name: 'chart', fn: chartIcon },
    { name: 'settings', fn: settingsIcon },
  ];

  for (const icon of icons) {
    // Inactive
    await sharp(Buffer.from(icon.fn(INACTIVE)))
      .resize(SIZE, SIZE)
      .png()
      .toFile(path.join(DIR, `${icon.name}.png`));

    // Active
    await sharp(Buffer.from(icon.fn(ACTIVE)))
      .resize(SIZE, SIZE)
      .png()
      .toFile(path.join(DIR, `${icon.name}-active.png`));

    console.log(`✓ ${icon.name}.png & ${icon.name}-active.png`);
  }

  console.log('\nDone! All 8 icons generated.');
}

generate().catch(console.error);
