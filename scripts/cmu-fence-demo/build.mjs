// Rebuilds public/cmu-fence from a copy of the CMU_Fence repo. Run it again when CMU Fence changes:
//   git clone https://github.com/cjin3/CMU_Fence      (outside this folder)
//   npm ci --prefix path/to/CMU_Fence/my-app          (for the exact React and router it uses)
//   node scripts/cmu-fence-demo/build.mjs path/to/CMU_Fence
// preview.webp is a 1100 by 980 screenshot of app/index.html?board, taken by hand.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { build, normalizePath } from 'vite'

const here = dirname(fileURLToPath(import.meta.url))
const out = join(here, '../../public/cmu-fence')
const repo = process.argv[2] && resolve(process.argv[2])
if (!repo || !existsSync(join(repo, 'my-app/src/Board.js'))) {
  console.error('Usage: node scripts/cmu-fence-demo/build.mjs path/to/CMU_Fence')
  process.exit(1)
}
const packages = join(repo, 'my-app/node_modules')
if (!existsSync(join(packages, 'react-router-dom'))) {
  console.error(`Install the app's packages first: npm ci --prefix ${join(repo, 'my-app')}`)
  process.exit(1)
}
const source = normalizePath(join(repo, 'my-app/src'))

// Everything is built in a temporary folder first, so a failed build leaves the current demo alone
const temp = mkdtempSync(join(tmpdir(), 'cmu-fence-demo-'))
const built = join(temp, 'app')

// The join page's background is shown under an 85% dark overlay, so it can be compressed a lot.
// The copy in the repo is damaged (it was once saved as text) and no browser can show it, so for
// now the demo has an invisible pixel instead, which looks the same. To bring the photo back, put
// a good copy at my-app/src/fencebackground.jpg and build again.
const photo = join(source, 'fencebackground.jpg')
const smallPhoto = join(temp, 'fencebackground.avif')
try {
  await sharp(photo).rotate().resize({ width: 1920, withoutEnlargement: true }).avif({ quality: 50, effort: 6 }).toFile(smallPhoto)
} catch (error) {
  console.warn(`fencebackground.jpg can't be read (${error.message}), so the demo goes without it`)
  await sharp({ create: { width: 1, height: 1, channels: 4, background: '#0000' } }).avif().toFile(smallPhoto)
}
console.log(`fencebackground: ${statSync(photo).size} bytes -> ${statSync(smallPhoto).size} bytes`)

// The real project's settings never reach the built files
const CONFIG = /const firebaseConfig = \{[^}]*\};/
const removeFirebaseConfig = {
  name: 'remove-firebase-config',
  enforce: 'pre',
  transform(code, id) {
    if (id.startsWith(source) && CONFIG.test(code)) return { code: code.replace(CONFIG, 'const firebaseConfig = {};'), map: null }
  },
}

await build({
  configFile: false,
  root: here,
  base: './',
  publicDir: false,
  logLevel: 'warn',
  plugins: [removeFirebaseConfig],
  resolve: {
    alias: [
      { find: /^firebase\/(app|database)$/, replacement: normalizePath(join(here, 'firebase.js')) },
      { find: /^cmu-fence\//, replacement: `${source}/` },
      { find: /^(\.\/)?fencebackground\.jpg$/, replacement: normalizePath(smallPhoto) },
    ],
  },
  esbuild: {
    // The app keeps its JSX in .js files
    loader: 'jsx',
    include: /\.jsx?$/,
    exclude: /node_modules/,
    jsx: 'automatic',
    // It logs the whole board on every change, and the browser would hold on to every copy
    pure: ['console.log'],
  },
  build: {
    outDir: built,
    emptyOutDir: true,
    assetsInlineLimit: 0,
    cssCodeSplit: false,
    rollupOptions: {
      input: join(here, 'main.js'),
      output: {
        inlineDynamicImports: true,
        entryFileNames: 'app.js',
        assetFileNames: ({ names }) => (names[0].endsWith('.css') ? 'app.css' : '[name][extname]'),
      },
    },
  },
})
writeFileSync(join(built, 'index.html'), readFileSync(join(here, 'app.html')))

for (const file of readdirSync(built)) {
  if (/AIza|drawcmu-3daa1|firebaseio|firebaseapp|firebasestorage|googleapis/i.test(readFileSync(join(built, file), 'latin1'))) {
    throw new Error(`${file} mentions the real Firebase project. Nothing was updated.`)
  }
}

// Files are overwritten rather than replaced, because Windows won't delete one the dev server has open
const live = join(out, 'app')
mkdirSync(live, { recursive: true })
for (const file of readdirSync(built)) writeFileSync(join(live, file), readFileSync(join(built, file)))
for (const file of readdirSync(live)) if (!existsSync(join(built, file))) rmSync(join(live, file), { recursive: true })
writeFileSync(join(out, 'index.html'), readFileSync(join(here, 'index.html')))
rmSync(temp, { recursive: true, force: true })
console.log('Built public/cmu-fence')
