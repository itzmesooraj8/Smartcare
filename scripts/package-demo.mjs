import { readFile, writeFile } from 'node:fs/promises'

const dir = new URL('../dist-demo/', import.meta.url)
const html = await readFile(new URL('demo.html', dir), 'utf8')
const script = /<script type="module" crossorigin src="(\.\/assets\/[^"]+)"><\/script>/
const stylesheet = /<link rel="stylesheet" crossorigin href="(\.\/assets\/[^"]+)">/
const js = html.match(script)
const css = html.match(stylesheet)
if (!js || !css) throw new Error('Unexpected portfolio demo build output.')
const [code, styles] = await Promise.all([
  readFile(new URL(js[1], dir), 'utf8'),
  readFile(new URL(css[1], dir), 'utf8'),
])
const standalone = html
  .replace(script, () => '<script type="module">' + code.replace(/<\/script/gi, '<\\/script') + '</script>')
  .replace(stylesheet, () => '<style>' + styles.replace(/<\/style/gi, '<\\/style') + '</style>')
await writeFile(new URL('SmartCare-MVP-Demo.html', dir), standalone)
console.log('Created dist-demo/SmartCare-MVP-Demo.html')
