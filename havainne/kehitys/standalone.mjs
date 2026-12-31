import { readFileSync, writeFileSync } from 'node:fs'

const text = (path) => readFileSync('dist' + path, 'utf8')
const data = (path, type) =>
  'data:' + type + ';base64,' + readFileSync('dist' + path).toString('base64')
const license = [
  '@fontsource-variable/inter',
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
]
  .map(
    (name) =>
      name + '\n' + readFileSync('node_modules/' + name + '/LICENSE', 'utf8'),
  )
  .join('\n\n')
const html = text('/index.html')
  .replace(
    /<script type="module" crossorigin src="([^"]+)"><\/script>/,
    (_, path) =>
      '<script type="module">' +
      text(path).replaceAll('</script>', '<\\/script>') +
      '</script>',
  )
  .replace(
    /<link rel="stylesheet" crossorigin href="([^"]+)">/,
    (_, path) =>
      '<style>' +
      text(path).replace(/\/assets\/[\w.-]+\.woff2/g, (url) =>
        data(url, 'font/woff2'),
      ) +
      '</style>',
  )
  .replaceAll('/mark.svg', data('/mark.svg', 'image/svg+xml'))
  .replaceAll('/polku.webp', data('/polku.webp', 'image/webp'))
  .replace(
    '</html>',
    () => '<!--\n' + license.replaceAll('--', '- -') + '\n-->\n</html>',
  )
if (html.includes('src="/assets/') || html.includes('href="/assets/'))
  throw Error('Assets missing')
writeFileSync('dist/Appi-appi.html', html)
