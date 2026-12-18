// `npm run pay`: builds the payment page from react-src/pay/ on the developers' stack (webpack 5, ts-loader,
// style-loader + css-loader, their tsconfig: TS 4.9, es5, strict, React 17):
//   pay/app.js                    the GitHub Pages demo (pay/demo.tsx), with pay/img/ copied from react-src/pay/img/
//   tests/react/dist/pay-live.js  <App /> with its live source, for tests/pay.cjs
// and checks what the developers asked for (frontend-requirements, 18.12.2026): no React 18 APIs, `import React` in
// every .tsx, no import.meta, no TS 5 syntax, only allowed packages, every CSS rule under .s10pay, no font files.
const path = require('path'), fs = require('fs');
const webpack = require('webpack');
const ts = require('typescript');
const ROOT = path.resolve(__dirname, '..'), SRC = path.join(ROOT, 'react-src', 'pay');
const fail = (m) => { console.error('pay: ' + m); process.exit(1); };

// 1. the rules, on the sources the developer gets
const files = fs.readdirSync(SRC).filter((f) => /\.(tsx?|css)$/.test(f));
for (const f of files) {
  const s = fs.readFileSync(path.join(SRC, f), 'utf8');
  if (/\.tsx$/.test(f) && !/^import React\b/m.test(s)) fail(`${f}: no \`import React from 'react'\``);
  if (/\b(createRoot|hydrateRoot|useId|useTransition|useDeferredValue|useSyncExternalStore|useInsertionEffect)\b/.test(s)) fail(`${f}: a React 18 API`);
  if (/import\.meta|\bsatisfies\b/.test(s)) fail(`${f}: import.meta or TS 5 syntax`);
  for (const m of s.matchAll(/from '([^'.][^']*)'/g)) if (!['react', 'react-dom'].includes(m[1])) fail(`${f}: imports ${m[1]}`);
  if (/\.css$/.test(f)) {
    const bare = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]*\{/g, '').replace(/\{[^{}]*\}/g, '{}');
    for (const sel of bare.split('{}').map((x) => x.trim()).filter(Boolean)) {
      for (const one of sel.replace(/^[}\s]+/, '').split(',')) if (one.trim() && !/^\.s10pay\b/.test(one.trim())) fail(`${f}: a rule outside .s10pay: «${one.trim()}»`);
    }
    if (/@font-face|url\(/.test(s)) fail(`${f}: font files or url() in the page CSS`);
  }
}

// 2. type check with the developers' tsconfig
const cfg = ts.parseJsonConfigFileContent(ts.readConfigFile(path.join(ROOT, 'tests/react/tsconfig.json'), ts.sys.readFile).config, ts.sys, path.join(ROOT, 'tests/react'));
const prog = ts.createProgram([path.join(ROOT, 'tests/react/css.d.ts'), path.join(SRC, 'App.tsx'), path.join(ROOT, 'pay/demo.tsx'), path.join(ROOT, 'tests/react/pay-live.tsx')], { ...cfg.options, noEmit: true });
const diags = ts.getPreEmitDiagnostics(prog);
if (diags.length) fail('TypeScript:\n' + ts.formatDiagnostics(diags, { getCanonicalFileName: (f) => f, getCurrentDirectory: () => ROOT, getNewLine: () => '\n' }));

// 3. webpack, the developers' loaders only
const base = require(path.join(ROOT, 'tests/react/webpack.config.cjs'));
const conf = (entry, out, file) => ({ ...base, context: ROOT, entry, output: { path: out, filename: file } });
webpack([conf('./pay/demo.tsx', path.join(ROOT, 'pay'), 'app.js'), conf('./tests/react/pay-live.tsx', path.join(ROOT, 'tests/react/dist'), 'pay-live.js')], (err, stats) => {
  if (err || stats.hasErrors()) fail(err ? err.message : stats.toString('errors-only'));
  fs.mkdirSync(path.join(ROOT, 'pay/img'), { recursive: true });
  for (const f of fs.readdirSync(path.join(SRC, 'img'))) fs.copyFileSync(path.join(SRC, 'img', f), path.join(ROOT, 'pay/img', f));
  const kb = (f) => (fs.statSync(f).size / 1024).toFixed(0) + ' KB';
  console.log(`pay: rules ok, TypeScript ok\n  pay/app.js ${kb(path.join(ROOT, 'pay/app.js'))} (demo), pay/img/ ${fs.readdirSync(path.join(SRC, 'img')).length} screens\n  tests/react/dist/pay-live.js ${kb(path.join(ROOT, 'tests/react/dist/pay-live.js'))}`);
});
