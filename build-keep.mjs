// makes keep.html: the home page with its code and fonts inside, so it can be saved as one file.
// npx esbuild has to be available. run: node build-keep.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const esbuild = process.env.ESBUILD ? [process.env.ESBUILD] : ['npx', '-y', 'esbuild'];
const js = execFileSync(esbuild[0], [...esbuild.slice(1), 'src/home.js', '--bundle', '--minify', '--format=esm'], { encoding: 'utf8' });
const css = readFileSync('style.css', 'utf8').replace(/url\((fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${readFileSync(f).toString('base64')})`);
const page = readFileSync('home.html', 'utf8')
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`)
  .replace('<script type="module" src="src/home.js"></script>', () => `<script type="text/plain" id="pet"><!--pet--></script>\n<script type="module">${js.replaceAll('</script', '<\\/script')}</script>`)
  .replace(/<link rel="(icon|apple-touch-icon)"[^>]*>\n/g, (tag, rel) => (rel === 'icon' ? `<link rel="icon" href="data:image/svg+xml;base64,${readFileSync('icon.svg').toString('base64')}">\n` : ''));
writeFileSync('keep.html', page);
console.log('keep.html', Math.round(page.length / 1024), 'kb');
