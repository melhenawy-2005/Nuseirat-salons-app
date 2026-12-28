import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
let number = '';
if (existsSync('dev/dev-config.local.js')) number = readFileSync('dev/dev-config.local.js', 'utf8').match(/testNumber\s*:\s*['"]\+?([\d\s-]+)['"]/)?.[1].replace(/\D/g, '') || '';
for (const f of readdirSync('public', { recursive: true })) {
  const path = `public/${f}`;
  if (statSync(path).isDirectory()) continue;
  const text = readFileSync(path, 'utf8');
  if (/dev-config\.local|service-?account|adminsdk|import-seed/i.test(path) || text.includes('PRIVATE KEY') || (number && text.includes(number))) {
    console.error('Deploy stopped:', path); process.exit(1);
  }
}
console.log('check-deploy OK');
