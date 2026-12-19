// Sets the app's ID, name and version everywhere they appear.
// Usage: npm run set-app -- --id com.yourstudio.yourgame --name "Your Game" --version 1.0.1
// The ID is permanent on Google Play once uploaded, so pick it before the first upload.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).join(' ').split(/\s*--/).filter(Boolean).map(s => { const i = s.indexOf(' '); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 1).replace(/^"|"$/g, '')]; }));
const { id, name, version } = args;
if (!id && !name && !version) { console.log('Usage: npm run set-app -- --id com.yourstudio.yourgame --name "Your Game" --version 1.0.1'); process.exit(1); }
if (id && !/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){1,}$/.test(id)) throw new Error('ID must look like com.yourstudio.yourgame (lowercase letters, digits, dots)');
if (id && id.startsWith('com.example')) throw new Error('Google Play rejects com.example IDs');

const rw = (f, fn) => { const p = join(root, f); if (existsSync(p)) writeFileSync(p, fn(readFileSync(p, 'utf8'))); };
const json = (f, fn) => rw(f, s => JSON.stringify(fn(JSON.parse(s)), null, 2) + '\n');

json('package.json', p => { if (id) p.build.appId = id; if (name) { p.productName = name; p.build.productName = name; } if (version) p.version = version; return p; });
json('capacitor.config.json', c => { if (id) c.appId = id; if (name) c.appName = name; return c; });
rw('android/app/build.gradle', s => {
  if (id) s = s.replace(/applicationId "[^"]*"/, `applicationId "${id}"`);
  if (version) {
    s = s.replace(/versionName "[^"]*"/, `versionName "${version}"`);
    // Play needs a bigger versionCode on every upload: 1.2.3 -> 10203
    const [a, b = 0, c = 0] = version.split('.').map(Number);
    s = s.replace(/versionCode \d+/, `versionCode ${a * 10000 + b * 100 + c}`);
  }
  return s;
});
if (name) rw('android/app/src/main/res/values/strings.xml', s => s.replace(/(<string name="app_name">)[^<]*/, `$1${name}`).replace(/(<string name="title_activity_main">)[^<]*/, `$1${name}`));
if (name) rw('electron/main.js', s => s.replace(/title: '[^']*'/, `title: '${name.replace(/'/g, "\\'")}'`));
console.log('Updated:', JSON.stringify({ id, name, version }));
