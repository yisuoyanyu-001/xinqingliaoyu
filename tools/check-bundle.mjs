// 构建产物安全扫描：确认前端没有泄露模型密钥或直连地址。
// 用法：npm run build && node tools/check-bundle.mjs

import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'out';
const suspects = [/sk-[A-Za-z0-9]{30,}/, /api\.deepseek\.com/];
const problems = [];
let scanned = 0;

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(js|html|json|txt)$/.test(entry.name)) {
      const text = fs.readFileSync(full, 'utf8');
      scanned += 1;
      for (const pattern of suspects) {
        const match = text.match(pattern);
        if (match) problems.push(`${full}: ${match[0].slice(0, 8)}***`);
      }
    }
  }
}

if (!fs.existsSync(ROOT)) {
  console.error(`[check-bundle] 找不到 ${ROOT}/，请先运行 npm run build`);
  process.exit(1);
}

walk(ROOT);

if (problems.length > 0) {
  console.error('[check-bundle] 发现疑似密钥/直连地址：');
  problems.forEach((p) => console.error('  ' + p));
  process.exit(1);
}

console.log(`[check-bundle] OK：扫描 ${scanned} 个文件，未发现密钥或模型直连地址`);
