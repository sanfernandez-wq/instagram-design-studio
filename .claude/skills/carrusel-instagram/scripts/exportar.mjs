#!/usr/bin/env node
// Exporta cada .slide de un HTML a PNG en tamaño real y controla errores comunes.
// Uso: node exportar.mjs pieza.html [carpeta-de-salida]
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [entrada, salidaArg] = process.argv.slice(2);
if (!entrada || !existsSync(entrada)) {
  console.error('Uso: node exportar.mjs pieza.html [carpeta-de-salida]');
  process.exit(2);
}
let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  console.error('Falta Playwright. Instalar con: npm install playwright && npx playwright install chromium');
  process.exit(2);
}

const html = resolve(entrada);
const salida = resolve(salidaArg ?? html.replace(/\.html?$/i, ''));
if (salida === html) {
  console.error('El archivo de entrada tiene que terminar en .html');
  process.exit(2);
}

// Corre dentro de la página, con el slide ya en tamaño real.
function controlar({ i, total }) {
  const slide = document.querySelectorAll('.slide')[i];
  const marco = slide.getBoundingClientRect();
  const res = [];
  const add = (nivel, msg) => { if (!res.some(r => r.msg === msg)) res.push({ nivel, msg }); };
  const corto = s => `"${s.trim().replace(/\s+/g, ' ').slice(0, 40)}"`;
  const rgba = c => { const n = c.match(/[\d.]+/g).map(Number); return n.length < 4 ? [...n, 1] : n; };
  const lum = c => c.slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
    .reduce((s, v, k) => s + v * [.2126, .7152, .0722][k], 0);

  const cargadas = new Set([...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/["']/g, '')));
  const bloques = new Set();
  const caminar = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
  while (caminar.nextNode()) {
    const nodo = caminar.currentNode, el = nodo.parentElement, txt = nodo.data;
    if (!txt.trim() || el.closest('[aria-hidden="true"], style, script')) continue;
    const st = getComputedStyle(el);
    if (st.visibility === 'hidden') continue;
    const rango = document.createRange();
    rango.selectNodeContents(nodo);
    const rects = [...rango.getClientRects()].filter(r => r.width && r.height);
    if (!rects.length) continue;

    const izq = Math.min(...rects.map(r => r.left)), der = Math.max(...rects.map(r => r.right));
    // La caja de la fuente es más alta que la letra: se mide el centro de cada renglón.
    const arr = Math.min(...rects.map(r => r.top + r.height * .25)), aba = Math.max(...rects.map(r => r.bottom - r.height * .25));
    for (let p = el; p; p = p === slide ? null : p.parentElement) {
      if (p !== slide && getComputedStyle(p).overflow === 'visible') continue;
      const c = p === slide ? marco : p.getBoundingClientRect();
      if (izq < c.left - 1 || der > c.right + 1 || arr < c.top - 1 || aba > c.bottom + 1) add('ERROR', `texto cortado: ${corto(txt)}`);
    }
    if (izq < marco.left + 40 || der > marco.right - 40) add('AVISO', `texto a menos de 40 px del costado: ${corto(txt)}`);

    const px = parseFloat(st.fontSize);
    if (px < 24) add('AVISO', `texto de ${px} px (mínimo 24): ${corto(txt)}`);

    const familia = st.fontFamily.split(',')[0].replace(/["']/g, '').trim();
    if (!cargadas.has(familia)) add('ERROR', `tipografía sin cargar: ${familia}`);

    let fondo = null;
    for (let p = el; p; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.backgroundImage !== 'none') break; // sobre imagen o degradado, mirar a ojo
      const c = rgba(s.backgroundColor);
      if (c[3] === 1) { fondo = c; break; }
      if (c[3] > 0) break;
    }
    if (fondo) {
      const t = rgba(st.color);
      const mezcla = [0, 1, 2].map(k => t[k] * t[3] + fondo[k] * (1 - t[3]));
      const [a, b] = [lum(mezcla), lum(fondo)].sort((x, y) => y - x);
      const ratio = (a + .05) / (b + .05), minimo = px >= 48 ? 3 : 4.5;
      if (ratio < minimo) add('AVISO', `contraste ${ratio.toFixed(1)}:1 (mínimo ${minimo}): ${corto(txt)}`);
    }

    let bloque = el;
    while (bloque !== slide && getComputedStyle(bloque).display.startsWith('inline')) bloque = bloque.parentElement;
    if (bloque !== slide) bloques.add(bloque);

    const n = txt.trim().match(/^0?(\d+)\s*\/\s*0?(\d+)$/);
    if (n && (+n[1] !== i + 1 || +n[2] !== total)) add('ERROR', `numeración ${corto(txt)} en el slide ${i + 1} de ${total}`);
  }

  const cajas = [...bloques];
  cajas.forEach((a, k) => cajas.slice(k + 1).forEach(b => {
    if (a.contains(b) || b.contains(a)) return;
    const x = a.getBoundingClientRect(), y = b.getBoundingClientRect();
    const w = Math.min(x.right, y.right) - Math.max(x.left, y.left), h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top);
    if (w > 4 && h > 4) add('AVISO', `textos superpuestos: ${corto(a.textContent)} y ${corto(b.textContent)}`);
  }));
  for (const img of slide.querySelectorAll('img')) if (!img.naturalWidth) add('ERROR', `imagen rota: ${img.getAttribute('src')}`);
  if (/\[[^\]]+\]/.test(slide.innerText)) add('AVISO', `queda texto por completar: ${slide.innerText.match(/\[[^\]]+\]/)[0]}`);
  return res;
}

const navegador = await chromium.launch();
let errores = 0;
try {
  const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1920 } });
  await pagina.goto(pathToFileURL(html).href, { waitUntil: 'networkidle' });
  await pagina.evaluate(() => document.fonts.ready);
  const total = await pagina.locator('.slide').count();
  if (!total) throw new Error('No hay elementos .slide en el HTML');

  mkdirSync(salida, { recursive: true });
  // Solo se borran exportaciones anteriores, por si ahora hay menos slides.
  for (const f of readdirSync(salida)) if (/^(\d{2}|vista-general)\.png$/.test(f)) rmSync(join(salida, f));

  await pagina.addStyleTag({ content: `
    .slide { display: none !important; }
    .slide.exportando { display: var(--exp-display) !important; position: fixed !important; inset: 0 auto auto 0 !important;
      transform: none !important; margin: 0 !important; z-index: 2147483647 !important; }` });
  const displays = await pagina.evaluate(() => {
    const hoja = [...document.styleSheets].at(-1); // la que se acaba de agregar
    hoja.disabled = true;
    const d = [...document.querySelectorAll('.slide')].map(s => getComputedStyle(s).display);
    hoja.disabled = false;
    return d;
  });

  const pngs = [];
  for (let i = 0; i < total; i++) {
    const medida = await pagina.evaluate(({ i, d }) => {
      const s = document.querySelectorAll('.slide');
      s.forEach(x => x.classList.remove('exportando'));
      s[i].style.setProperty('--exp-display', d);
      s[i].classList.add('exportando');
      const r = s[i].getBoundingClientRect();
      return { width: Math.round(r.width), height: Math.round(r.height) };
    }, { i, d: displays[i] });
    await pagina.setViewportSize(medida);
    // Recién ahora se piden las fuentes de este slide.
    await pagina.evaluate(async () => {
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      await document.fonts.ready;
    });
    const nombre = `${String(i + 1).padStart(2, '0')}.png`;
    await pagina.screenshot({ path: join(salida, nombre), clip: { x: 0, y: 0, ...medida } });
    pngs.push({ nombre, ...medida });

    const res = await pagina.evaluate(controlar, { i, total });
    console.log(`${nombre}  ${medida.width}×${medida.height}${res.length ? '' : '  ok'}`);
    for (const { nivel, msg } of res) {
      if (nivel === 'ERROR') errores++;
      console.log(`  ${nivel}  ${msg}`);
    }
  }

  const vista = await navegador.newPage({ viewport: { width: 1640, height: 800 } });
  await vista.setContent(`<body style="margin:0;padding:20px;background:#ddd;display:grid;grid-template-columns:repeat(4,1fr);gap:20px;align-items:start">${
    pngs.map(p => `<img style="width:100%" src="data:image/png;base64,${readFileSync(join(salida, p.nombre)).toString('base64')}">`).join('')}</body>`);
  await vista.waitForLoadState('load');
  await vista.screenshot({ path: join(salida, 'vista-general.png'), fullPage: true });
} finally {
  await navegador.close();
}
console.log(`\n${salida}\n${errores ? `${errores} error(es) por corregir` : 'Sin errores'}`);
process.exitCode = errores ? 1 : 0;
