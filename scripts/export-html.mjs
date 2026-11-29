import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { build } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const tmpDir = path.resolve(rootDir, '.tmp-standalone');
const releaseDir = path.resolve(rootDir, 'release');
const outputHtml = path.resolve(releaseDir, 'la-vecchia-e-lov.html');

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function exportStandaloneHtml() {
  fs.rmSync(tmpDir, { recursive: true, force: true });
  fs.mkdirSync(releaseDir, { recursive: true });

  await build({
    root: rootDir,
    mode: 'production',
    configFile: path.resolve(rootDir, 'vite.config.ts'),
    base: './',
    build: {
      outDir: tmpDir,
      emptyOutDir: true,
      cssCodeSplit: false,
      assetsInlineLimit: 4_000_000,
      rollupOptions: {
        output: {
          format: 'iife',
          entryFileNames: 'bundle.js',
          assetFileNames: 'asset-[name][extname]',
        },
      },
    },
  });

  const htmlPath = path.resolve(tmpDir, 'index.html');
  let html = fs.readFileSync(htmlPath, 'utf8');

  const files = fs.readdirSync(tmpDir);
  const cssFile = files.find((f) => f.endsWith('.css'));
  const jsFile = files.find((f) => f.endsWith('.js'));

  if (!cssFile || !jsFile) {
    throw new Error('Expected built CSS and JS files in temporary bundle directory.');
  }

  const cssContent = fs.readFileSync(path.resolve(tmpDir, cssFile), 'utf8');
  const cssTagRegex = new RegExp(
    `<link[^>]+href="[^"]*${escapeRegExp(cssFile)}"[^>]*>`,
    'i'
  );
  if (!cssTagRegex.test(html)) {
    throw new Error(`Could not locate stylesheet tag for ${cssFile}`);
  }
  html = html.replace(cssTagRegex, () => `<style>\n${cssContent}\n</style>`);

  const jsContent = fs.readFileSync(path.resolve(tmpDir, jsFile), 'utf8');
  const safeJs = jsContent.replace(/<\/script>/gi, '<\\/script>');
  const jsTagRegex = new RegExp(
    `<script[^>]+src="[^"]*${escapeRegExp(jsFile)}"[^>]*>\\s*</script>`,
    'i'
  );
  if (!jsTagRegex.test(html)) {
    throw new Error(`Could not locate script tag for ${jsFile}`);
  }

  // Inline favicon and touch icon so the standalone HTML keeps its icon completely offline
  const faviconPath = path.resolve(rootDir, 'public/favicon.png');
  if (fs.existsSync(faviconPath)) {
    const faviconB64 = fs.readFileSync(faviconPath).toString('base64');
    html = html.replace(
      /<link[^>]+href="\.\/favicon\.png"[^>]*>/i,
      () => `<link rel="icon" type="image/png" href="data:image/png;base64,${faviconB64}" />`
    );
  }
  const touchIconPath = path.resolve(rootDir, 'public/icon-192.png');
  if (fs.existsSync(touchIconPath)) {
    const touchB64 = fs.readFileSync(touchIconPath).toString('base64');
    html = html.replace(
      /<link[^>]+href="\.\/icon-192\.png"[^>]*>/i,
      () =>
        `<link rel="apple-touch-icon" sizes="192x192" href="data:image/png;base64,${touchB64}" />`
    );
  }
  // Remove external manifest & og:image relative links in single-file offline HTML
  html = html.replace(/\s*<link[^>]+rel="manifest"[^>]*>\s*/i, '\n');

  // Remove the external module script tag from <head> and inject the inline IIFE before </body>
  html = html.replace(jsTagRegex, () => '');
  html = html.replace(/<\/body>/i, () => `<script>\n${safeJs}\n</script>\n</body>`);

  fs.writeFileSync(outputHtml, html, 'utf8');
  fs.rmSync(tmpDir, { recursive: true, force: true });

  const sizeKb = (fs.statSync(outputHtml).size / 1024).toFixed(1);
  console.log(`Standalone HTML exported: ${outputHtml} (${sizeKb} KB)`);
}

exportStandaloneHtml().catch((err) => {
  console.error('Failed to export standalone HTML:', err);
  process.exit(1);
});
