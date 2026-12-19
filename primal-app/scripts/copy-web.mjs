// Copies the game from ../public/primal into www/, which both Electron and Capacitor load.
import { cpSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, '..', 'public', 'primal');
const out = join(root, 'www');
rmSync(out, { recursive: true, force: true });
cpSync(src, out, { recursive: true });
console.log('Copied game files to www/');
