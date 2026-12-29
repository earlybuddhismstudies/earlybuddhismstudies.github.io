/* Check generated study layouts against real shared assets in Chromium.
   Preview files overlay the repository only inside a loopback HTTP server;
   neither source requests nor generated drafts are copied into the public site. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, readFile, readdir, lstat, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, relative, join, extname, sep } from 'node:path';
import { illustrationAuditExpression } from './illustration-layout-audit.mjs';
import { conceptArtAuditExpression } from './concept-art-audit.mjs';

const [repoArg, previewArg, executable = 'google-chrome', outputArg, fixtureMode] = process.argv.slice(2);
assert.ok(repoArg && previewArg && outputArg,
  'Usage: node test_page_factory_browser.mjs REPO_ROOT PREVIEWS_DIR CHROME OUTPUT_DIR');
const root = resolve(repoArg), previews = resolve(previewArg), output = resolve(outputArg);
assert.ok(!fixtureMode || ['--illustration-fixture', '--concept-remodel'].includes(fixtureMode), 'Unknown preview browser option');
const remodeling = fixtureMode === '--concept-remodel';
const illustrationFixture = fixtureMode === '--illustration-fixture' ? await readFile(join(root, '.github/fixtures/illustration-layout-smoke.html'), 'utf8') : null;
const customOpeningSource = '/assets/lotus/lotus.webp';
// The artwork enhancer legitimately switches the authored drawing to its
// registered transparent day/night derivative. Verify that exact derivative,
// rather than accepting an unrelated replacement image.
const customOpeningVariants = illustrationFixture
  ? JSON.parse(await readFile(join(root, 'assets/lotus/alpha/manifest.json'), 'utf8')).images[customOpeningSource]
  : null;
function withCustomOpening(source) {
  // An explicitly unpublished demo variant exercises an authored opening
  // image on the ordinary template, independently of the Ana pilot exception.
  const image = '<figure style="max-width:16rem;margin:1rem 0">' +
    '<img src="' + customOpeningSource + '" alt="Technical fixture: the existing White Lotus drawing" ' +
    'style="display:block;width:100%;height:auto">' +
    '<figcaption>Unpublished custom-opening placement fixture.</figcaption></figure>';
  const result = source.replace(/(<section id="concept-overview"><h2>[^<]*<\/h2>)/, '$1' + image);
  assert.notEqual(result, source, 'Concept demo has its expected overview section');
  return result;
}
const inside = (parent, child) => child === parent || child.startsWith(parent + sep);
assert.ok(!inside(root, previews) && !inside(root, output), 'Reports and previews must stay outside the repository');
await mkdir(output, { recursive: true });
const results = [];
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp',
  '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2' };

async function regularFile(path, parent) {
  if (!inside(parent, path)) return false;
  let cursor = parent;
  for (const component of relative(parent, path).split(sep).filter(Boolean)) {
    cursor = join(cursor, component);
    try { if ((await lstat(cursor)).isSymbolicLink()) return false; }
    catch (error) { if (error.code === 'ENOENT') return false; throw error; }
  }
  try { return (await lstat(path)).isFile(); }
  catch (error) { if (error.code === 'ENOENT') return false; throw error; }
}

async function htmlFiles(directory) {
  const paths = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    assert.ok(!entry.isSymbolicLink(), 'Preview symlinks are not supported');
    if (entry.isDirectory()) paths.push(...await htmlFiles(path));
    else if (entry.isFile() && entry.name.endsWith('.html')) paths.push(path);
  }
  return paths.sort();
}

const files = await htmlFiles(previews);
assert.ok(files.length > 0 && files.length <= 30, 'Expected one to thirty generated preview pages');
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://127.0.0.1');
    let path = decodeURIComponent(url.pathname);
    if (path.endsWith('/')) path += 'index.html';
    const parts = path.slice(1).split('/');
    if (parts.some(part => !part || part === '..' || part.startsWith('.') || part.startsWith('_'))) {
      response.writeHead(404); response.end(); return;
    }
    const candidate = resolve(previews, ...parts), fallback = resolve(root, ...parts);
    const selected = await regularFile(candidate, previews) ? candidate :
      await regularFile(fallback, root) ? fallback : null;
    if (!selected) { response.writeHead(404); response.end(); return; }
    let data = await readFile(selected);
    if (illustrationFixture && url.searchParams.has('concept-opening-fixture') &&
        extname(selected) === '.html' && data.includes('data-page-factory-kind="concept"')) {
      data = Buffer.from(withCustomOpening(data.toString('utf8')));
    }
    response.writeHead(200, { 'Content-Type': mime[extname(selected)] || 'application/octet-stream',
      'Cache-Control': 'no-store' });
    response.end(data);
  } catch (error) { response.writeHead(500); response.end('Preview could not be served'); }
});
await new Promise((resolveListen, reject) => {
  server.once('error', reject); server.listen(0, '127.0.0.1', resolveListen);
});
const base = 'http://127.0.0.1:' + server.address().port;
const profile = await mkdtemp(join(tmpdir(), 'ebs-page-factory-browser-'));
const chrome = spawn(executable, ['--headless', '--no-sandbox', '--disable-gpu',
  '--disable-dev-shm-usage', '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'],
  { stdio: ['ignore', 'ignore', 'pipe'] });
let launchError;
let chromeError = '';
chrome.stderr.on('data', data => { chromeError = (chromeError + data.toString()).slice(-4000); });
chrome.on('error', error => { launchError = error; });
chrome.on('exit', code => {
  if (code) launchError = new Error('Chromium exited with code ' + code + ': ' + chromeError);
});
const sleep = ms => new Promise(resolveWait => setTimeout(resolveWait, ms));
async function waitFor(fn, label, timeout = 15000) {
  const until = Date.now() + timeout;
  let last;
  while (Date.now() < until) {
    if (launchError) throw launchError;
    try { if (await fn()) return; } catch (error) { last = error; }
    await sleep(100);
  }
  throw new Error('Timed out: ' + label + (last ? ' (' + last.message + ')' : ''));
}
let socket, failed, captureFailure, activeCase;
try {
  let port;
  await waitFor(async () => {
    port = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0];
    return !!port;
  }, 'Chromium startup');
  const pages = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  socket = new WebSocket(pages.find(page => page.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolveOpen, reject) => {
    socket.addEventListener('open', resolveOpen, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  let serial = 0;
  const pending = new Map();
  socket.addEventListener('message', event => {
    const data = JSON.parse(event.data), task = pending.get(data.id);
    if (!task) return;
    pending.delete(data.id); clearTimeout(task.timer);
    if (data.error) task.reject(new Error(data.error.message)); else task.resolve(data.result);
  });
  const call = (method, params = {}) => new Promise((resolveCall, reject) => {
    const id = ++serial;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(method + ' timeout')); }, 15000);
    pending.set(id, { resolve: resolveCall, reject, timer });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expression => {
    const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };
  captureFailure = async () => {
    if (!activeCase) return;
    const filename = 'failure-' + activeCase.path.slice(1).replace(/[^a-zA-Z0-9._-]+/g, '-') + '-' + activeCase.width + '.png';
    const screenshot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    await writeFile(join(output, filename), Buffer.from(screenshot.data, 'base64'));
    results.push({ ...activeCase, passed: false, screenshot: filename, error: failed.message });
  };
  await call('Page.enable');
  for (const file of files) {
    const path = '/' + relative(previews, file).split(sep).join('/');
    const source = await readFile(file, 'utf8');
    // Wide readings are where a short explanation beside a tall figure can
    // leave the largest blank area. Only illustrated inputs need this extra visit.
    const widths = remodeling || illustrationFixture || /ebs-illustrated-passage|prose-illustrated|<img\b/.test(source) ? [390, 1280, 1920] : [390, 1280];
    const variants = illustrationFixture && source.includes('data-page-factory-kind="concept"') ? ['', 'custom-opening'] : [''];
    for (const variant of variants) for (const width of (variant ? [390, 1280] : widths)) {
      activeCase = { path, width, variant };
      const query = variant ? '?concept-opening-fixture=1' : '';
      const height = width < 600 ? 844 : 900;
      await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      await call('Page.navigate', { url: base + path + query });
      await waitFor(() => evaluate(`location.pathname===${JSON.stringify(path)} && location.search===${JSON.stringify(query)} &&
        document.readyState==='complete' && getComputedStyle(document.body).visibility==='visible' &&
        !!document.getElementById('ebs-feedback-launch') && !!document.getElementById('ebs-back-to-top')`),
      path + ' shared layout and controls');
      await evaluate('document.fonts.ready.then(()=>true)');
      if (path.startsWith('/study/')) {
        await waitFor(() => evaluate("document.documentElement.dataset.ebsConceptMagazineReady==='1'"),
          'Concept magazine enhancement');
      }
      const metrics = await evaluate(`(() => {
        const source = new DOMParser().parseFromString(${JSON.stringify(source)}, 'text/html');
        const ids = [...source.querySelectorAll('[id]')].map(element => element.id);
        const live = [...document.querySelectorAll('[id]')];
        const h1 = document.querySelector('main h1') || document.querySelector('h1');
        const rect = h1?.getBoundingClientRect();
        const navs = [...document.querySelectorAll(${JSON.stringify(remodeling ? 'nav[aria-label="Article contents"]' : 'nav[data-page-factory-contents]')})];
        const links = navs.flatMap(nav => [...nav.querySelectorAll('a[href^="#"]')]);
        const target = href => document.getElementById(decodeURIComponent(href.slice(1)));
        return {kind:${remodeling ? "'concept'" : 'document.body.dataset.pageFactoryKind'}, title:h1?.textContent.trim(),
          titles:document.querySelectorAll('h1').length, width:innerWidth,
          overflow:document.documentElement.scrollWidth>innerWidth+2,
          titleFits:!!rect && rect.width>0 && rect.left>=-1 && rect.right<=innerWidth+1,
          missingIds:ids.filter(id=>!document.getElementById(id)),
          repeatedSourceIds:ids.filter(id=>live.filter(element=>element.id===id).length!==1),
          contentsLinks:links.length, missingTargets:links.map(link=>link.getAttribute('href')).filter(href=>!target(href)),
          feedbackCount:document.querySelectorAll('#ebs-feedback-launch').length,
          returnCount:document.querySelectorAll('#ebs-back-to-top').length,
          draft:document.querySelector('meta[name="robots"]')?.content.includes('noindex') || false};
      })()`);
      let expectedSource;
      if (variant) {
        const mode = await evaluate("document.documentElement.hasAttribute('data-ebs-night') ? 'night' : 'day'");
        expectedSource = customOpeningVariants[mode].split('?')[0];
      }
      const conceptArtwork = metrics.kind === 'concept' ? await evaluate(conceptArtAuditExpression(
        variant ? { expectedSource } : {})) : null;
      if (conceptArtwork) assert.deepEqual(conceptArtwork.errors, [],
        path + ' ' + variant + ' concept artwork: ' + JSON.stringify(conceptArtwork));
      if (illustrationFixture) {
        // Only the explicitly unpublished demo run receives this test fixture.
        // Actual request previews are inspected exactly as generated.
        const inserted = await evaluate('(()=>{ const source=new DOMParser().parseFromString(' +
          JSON.stringify(illustrationFixture) + ',"text/html"); const sample=source.querySelector("#fixture-compact > figure");' +
          'const section=document.querySelector(".concept-magazine-article > section, .ts-section");' +
          'if(!section||!sample)return false; section.append(sample); return true; })()');
        assert.ok(inserted, path + ' technical demo contains its illustrated fixture');
      }
      const illustrations = await evaluate(illustrationAuditExpression());
      if (illustrationFixture) assert.equal(illustrations.compact, 1, path + ' fixture is actually audited');
      assert.deepEqual(illustrations.errors, [], path + ' illustrated explanation: ' + JSON.stringify(illustrations));
      const filename = path.slice(1).replace(/[^a-zA-Z0-9._-]+/g, '-') + '-' + width + (variant ? '-' + variant : '') + '.png';
      const screenshot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
      await writeFile(join(output, filename), Buffer.from(screenshot.data, 'base64'));
      const row = { path, width, variant, ...metrics, illustrations, conceptArtwork, screenshot: filename };
      results.push(row);
      assert.equal(metrics.titles, 1, path + ' has one title');
      assert.ok(metrics.title && metrics.titleFits && !metrics.overflow,
        path + ' fits its viewport: ' + JSON.stringify(metrics));
      assert.deepEqual(metrics.missingIds, [], path + ' keeps source anchors');
      assert.deepEqual(metrics.repeatedSourceIds, [], path + ' has unique source anchors');
      assert.ok(metrics.contentsLinks > 0, path + ' has generated contents');
      assert.deepEqual(metrics.missingTargets, [], path + ' contents destinations resolve');
      assert.equal(metrics.feedbackCount, 1, path + ' keeps Participate');
      assert.equal(metrics.returnCount, 1, path + ' keeps return-to-top');
      if (remodeling) {
        const reading = await evaluate(`(() => {
          const article=document.querySelector('.concept-magazine-article');
          const chapters=[...(article?.querySelectorAll(':scope > section[data-concept-remodel-chapter], :scope > section[id^="reader-"]')||[])]
            .filter(section=>section.id!=='reader-research');
          const heading=chapters[0]?.querySelector(':scope > h2');
          const research=document.getElementById('reader-research-materials');
          const target=[...(research?.querySelectorAll('h3[id]')||[])][0] || research?.querySelector('[id]');
          const link=chapters[0]?.querySelector('a[href]');
          return {chapterCount:chapters.length, firstChapter:chapters[0]?.id,
            headingId:heading?.id, sourceId:target?.id, researchClosed:!!research&&!research.open,
            decoration:link?getComputedStyle(link).textDecorationStyle:null};
        })()`);
        assert.ok(reading.chapterCount > 0 && reading.researchClosed && reading.sourceId,
          path + ' exposes reading chapters and retains its separate source material');
        if (reading.decoration) assert.equal(reading.decoration, 'dotted', path + ' prose links retain dotted underlines');
        const chapterNav = await evaluate(`(() => {
          const article=document.querySelector('.concept-magazine-article');
          const marked=[...article.querySelectorAll(':scope > section[data-concept-remodel-chapter][id]')];
          if (!marked.length) return {expected:[],navs:[]};
          const expected=[...marked.map(section=>section.id), 'reader-research'];
          const navs=[...document.querySelectorAll('nav[aria-label="Article contents"]')].map(nav=>
            [...nav.querySelectorAll('.toc > li > a[href^="#"]')].map(a=>decodeURIComponent(a.hash.slice(1)))
              .filter(id=>expected.includes(id)));
          return {expected,navs};
        })()`);
        if (chapterNav.expected.length) {
          assert.ok(chapterNav.navs.length >= 2, path + ' has separate desktop and mobile contents');
          for (const links of chapterNav.navs) assert.deepEqual(links, chapterNav.expected,
            path + ' links each actual subject chapter and research in reading order, once per contents');
        }
        await evaluate(`document.getElementById(${JSON.stringify(reading.firstChapter)}).scrollIntoView({block:'start',behavior:'instant'})`);
        if (chapterNav.expected.includes(reading.firstChapter)) {
          await waitFor(()=>evaluate(`(() => {
            const navs=[...document.querySelectorAll('nav[aria-label="Article contents"]')];
            const expected=${JSON.stringify(reading.firstChapter)};
            return navs.length>=2&&navs.every(nav=>[...nav.querySelectorAll('.toc > li > a[aria-current="location"]')]
              .some(a=>decodeURIComponent(a.hash.slice(1))===expected));
          })()`), path + ' the visible subject chapter is active on both contents while research is closed');
        }
        const chapterShot = await call('Page.captureScreenshot', { format:'png', captureBeyondViewport:false });
        const chapterFile = filename.replace('.png', '-chapter.png');
        await writeFile(join(output,chapterFile),Buffer.from(chapterShot.data,'base64'));
        await evaluate(`location.hash=${JSON.stringify('#'+reading.sourceId)}`);
        await waitFor(()=>evaluate(`(()=>{
          const target=document.getElementById(${JSON.stringify(reading.sourceId)});
          const rect=target?.getBoundingClientRect();
          return document.getElementById('reader-research-materials').open&&rect?.top>=0&&rect.top<innerHeight;
        })()`), path + ' old research anchor reveals its new disclosure');
        const referenceShot = await call('Page.captureScreenshot', { format:'png', captureBeyondViewport:false });
        const referenceFile = filename.replace('.png','-reference.png');
        await writeFile(join(output,referenceFile),Buffer.from(referenceShot.data,'base64'));
        await evaluate(`document.querySelector('header button[aria-label="Focus mode"]').click()`);
        await waitFor(()=>evaluate("document.body.classList.contains('ps-focus')"), path + ' Focus mode');
        const focusArtwork = await evaluate(conceptArtAuditExpression());
        assert.deepEqual(focusArtwork.errors, [], path + ' opening artwork also fits Focus mode');
        await evaluate(`document.querySelector('header button[aria-label="Focus mode"]').click()`);
        row.remodeling = {...reading, chapterNav, chapterScreenshot:chapterFile, referenceScreenshot:referenceFile, focusArtwork};
      }
      console.log(path + ' ' + width + 'px' + (variant ? ' ' + variant : '') + ' PASS');
    }
  }
} catch (error) {
  failed = error; console.error(error.stack || String(error)); process.exitCode = 1;
  try { await captureFailure?.(); }
  catch (captureError) { console.error('Failure screenshot unavailable: ' + captureError.message); }
} finally {
  await writeFile(join(output, 'browser-report.json'), JSON.stringify({
    schema_version: 1, scope: 'Generated previews at 390 and 1280 CSS pixels, plus 1920 for illustrated inputs and concept remodeling; includes source anchors, opening art and prose/illustration balance. Screenshots require separate visual review; these checks do not certify scholarship.',
    passed: !failed, error: failed?.message || null, results,
  }, null, 2) + '\n');
  socket?.close(); chrome.kill('SIGTERM');
  server.closeAllConnections(); await new Promise(resolveClose => server.close(resolveClose));
  await rm(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
}
