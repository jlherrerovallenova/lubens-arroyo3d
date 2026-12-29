const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const esbuild = require('esbuild');

fs.mkdirSync('dist/assets', { recursive: true });
fs.mkdirSync('assets', { recursive: true });

esbuild.buildSync({
  entryPoints: ['src/backend_shim.js'],
  bundle: true,
  minify: true,
  format: 'iife',
  outfile: path.join('dist', 'backend-sdk.js'),
});

fs.copyFileSync(path.join('dist', 'backend-sdk.js'), 'backend-sdk.js');

const fullData = JSON.parse(fs.readFileSync('src/data.json', 'utf8'));
const { geo, plans, elev, ...coreData } = fullData;

const lazyBundles = { geo, plans, elev };
const __av = {};
for (const d of ['assets', path.join('dist', 'assets')]) {
  for (const f of fs.readdirSync(d)) {
    if (/\.[0-9a-f]{8}\.json$/.test(f)) fs.unlinkSync(path.join(d, f));
  }
}
for (const [name, payload] of Object.entries(lazyBundles)) {
  const json = JSON.stringify(payload || {});
  const h = crypto.createHash('md5').update(json).digest('hex').slice(0, 8);
  __av[name] = h;
  fs.writeFileSync(path.join('assets', `${name}.json`), json, 'utf8');
  fs.writeFileSync(path.join('assets', `${name}.${h}.json`), json, 'utf8');
  fs.writeFileSync(path.join('dist', 'assets', `${name}.json`), json, 'utf8');
  fs.writeFileSync(path.join('dist', 'assets', `${name}.${h}.json`), json, 'utf8');
}
coreData.__av = __av;

let s = fs.readFileSync('src/app_template.html', 'utf8');
const d = JSON.stringify(coreData).replace(/<\//g, '<\\/');
s = s.replace('/*DATA*/', d);

const backendCfg = {
  url: process.env.AMPLIFY_BACKEND_URL || '',
  key: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY || '',
};
s = s.replace('/*BACKEND_CFG*/', JSON.stringify(backendCfg));

const old1 = '    downloads = dl || null;';
if (s.includes(old1)) {
  s = s.replace(
    old1,
    '    downloads = dl || (window.claude ? null : {save: async ({filename, data}) => { const blob = data instanceof Blob ? data : new Blob([data], {type: filename.endsWith(\'.svg\')?\'image/svg+xml\':\'text/csv;charset=utf-8\'}); const a = document.createElement(\'a\'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href); a.remove();}, 1000); }});'
  );
}

const favSvg = encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1C2426"/><path d="M16 46V22l16-8 16 8v24h-9V30H25v16z" fill="#E8962E"/></svg>');
const head =
  '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
  '<meta name="description" content="Lubens Portales 9 a 16 en Arroyo de la Encomienda (Valladolid): visor 3D interactivo, soleamiento solar, planos y disponibilidad en directo.">' +
  '<meta property="og:type" content="website">' +
  '<meta property="og:title" content="Lubens · Portales 9 a 16 · Visor 3D y Disponibilidad">' +
  '<meta property="og:description" content="Explora las viviendas de Lubens Portales 9 a 16 en 3D, consulta planos comerciales, soleamiento real y disponibilidad actualizada.">' +
  `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,${favSvg}">` +
  '<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui,sans-serif}img{max-width:100%}[hidden]{display:none!important}</style></head><body>';

const html = head + s + '</body></html>';
fs.writeFileSync('index.html', html, 'utf8');
fs.writeFileSync(path.join('dist', 'index.html'), html, 'utf8');
console.log(`build ok: index.html ${(Buffer.byteLength(html)/1024).toFixed(1)} KB + lazy assets (geo/plans/elev)`);
