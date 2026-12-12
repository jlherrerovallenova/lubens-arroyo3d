const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');

fs.mkdirSync('dist', { recursive: true });

esbuild.buildSync({
  entryPoints: ['src/backend_shim.js'],
  bundle: true,
  minify: true,
  format: 'iife',
  outfile: path.join('dist', 'backend-sdk.js'),
});

fs.copyFileSync(path.join('dist', 'backend-sdk.js'), 'backend-sdk.js');

let s = fs.readFileSync('src/app_template.html', 'utf8');
const d = fs.readFileSync('src/data.json', 'utf8').replace(/<\//g, '<\\/');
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

const head =
  '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui,sans-serif}img{max-width:100%}[hidden]{display:none!important}</style></head><body>';

const html = head + s + '</body></html>';
fs.writeFileSync('index.html', html, 'utf8');
fs.writeFileSync(path.join('dist', 'index.html'), html, 'utf8');
console.log('build ok: dist/index.html & dist/backend-sdk.js updated');
