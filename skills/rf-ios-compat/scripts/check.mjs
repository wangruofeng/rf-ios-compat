import { createRequire } from 'node:module';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const string = { type: 'string' };
const multiple = { ...string, multiple: true };
const { values: opts, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    tap: multiple, size: multiple, target: string, items: string, engine: string,
    theme: string, dpr: string, wait: string, close: string, count: string,
    'max-height': string, 'max-item-height': string, out: string, help: { type: 'boolean' }
  }
});
if (opts.help) {
  console.log(`node check.mjs URL [--tap 选择器]... [--target 选择器] [--items 子选择器]
  [--size 390x674]... [--theme light|dark|both] [--engine webkit|chromium|both]
  [--dpr 3] [--wait 300] [--close outside|escape|toggle] [--out 输出父目录]
  [--count 项数] [--max-height 高度上限] [--max-item-height 单项高度上限]
尺寸单位为 CSS px，等待时间为毫秒。每次测试创建独立的结果目录。`);
  process.exit(0);
}
function requireOption(condition, message) {
  if (!condition) throw new Error(message);
}
requireOption(positionals.length === 1, '请提供一个网页 URL，参数说明见 --help');
const url = new URL(positionals[0]);
requireOption(['https:', 'http:'].includes(url.protocol) && !url.username && !url.password, '仅支持无账号密码的 HTTP(S) URL');
const engines = opts.engine && opts.engine !== 'both' ? [opts.engine] : ['webkit', 'chromium'];
const themes = opts.theme === 'both' ? ['light', 'dark'] : [opts.theme ?? 'light'];
requireOption(engines.every(e => ['webkit', 'chromium'].includes(e)), '未知浏览器');
requireOption(themes.every(t => ['light', 'dark'].includes(t)), '未知主题');
const sizes = (opts.size ?? ['390x674', '320x568', '667x320']).map(size => {
  requireOption(/^\d+x\d+$/.test(size), '尺寸格式应为 390x674');
  const [width, height] = size.split('x').map(Number);
  requireOption([width, height].every(n => n >= 100 && n <= 4096), '视口尺寸超出范围');
  return { width, height };
});
const dpr = Number(opts.dpr ?? 3);
const wait = Number(opts.wait ?? 300);
requireOption(dpr >= 1 && dpr <= 4 && wait >= 0 && wait <= 30000, '请检查 --dpr 与 --wait');
for (const key of ['count', 'max-height', 'max-item-height']) {
  if (opts[key] !== undefined) requireOption(Number.isInteger(+opts[key]) && +opts[key] > 0, key + ' 必须为正整数');
}
requireOption(!(opts.count || opts['max-item-height']) || opts.items, '检查子项需要 --items');
requireOption(!(opts.items || opts.close || opts['max-height']) || opts.target, '请指定 --target');
if (opts.close) requireOption(['escape', 'outside', 'toggle'].includes(opts.close) &&
  (opts.close !== 'toggle' || opts.tap?.length), '请检查 --close 和 --tap');

let pw;
for (const dir of [process.cwd(), join(homedir(), '.cache', 'rf-ios-compat')]) {
  const local = createRequire(resolve(dir, 'package.json'));
  try { pw = local('playwright'); break; }
  catch (error) { if (error.code !== 'MODULE_NOT_FOUND') throw error; }
}
requireOption(pw, '未找到 playwright，按 SKILL.md 的依赖说明安装。');
const parent = resolve(opts.out ?? tmpdir());
await mkdir(parent, { recursive: true });
const output = await mkdtemp(join(parent, 'ios-compat-'));
console.log('输出目录', output);
const results = [];
const snap = (page, id, stage) => page.screenshot({
  path: join(output, id + '-' + stage + '.png'), scale: 'css', timeout: 8000
});

async function run(browser, row) {
  const { viewport, theme, id } = row;
  const context = await browser.newContext({
    viewport, isMobile: true, hasTouch: true, deviceScaleFactor: dpr, colorScheme: theme
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', error => row.errors.push(error.message.slice(0, 250)));
  try {
    const response = await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 30000 });
    row.status = response?.status();
    requireOption(response?.ok(), 'HTTP ' + row.status);
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.waitForTimeout(wait);
    await snap(page, id, 'before');
    for (const selector of opts.tap ?? []) await page.locator(selector).tap();
    const target = page.locator(opts.target ?? 'body');
    await target.waitFor({ state: 'visible' });
    await page.waitForTimeout(wait);
    await snap(page, id, 'after');
    const measure = element => {
      const { x, y, width, height } = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return { x, y, width, height, scrollHeight: element.scrollHeight,
        display: style.display, position: style.position, overflowY: style.overflowY,
        minHeight: style.minHeight, maxHeight: style.maxHeight, rows: style.gridTemplateRows };
    };
    row.screen = await page.evaluate(() => ({
      width: innerWidth, height: innerHeight, contentWidth: document.documentElement.scrollWidth,
      visualHeight: visualViewport?.height, dpr: devicePixelRatio
    }));
    row.target = await target.evaluate(measure);
    const box = row.target;
    if (row.screen.contentWidth > row.screen.width + 1) row.errors.push('页面横向溢出');
    if (row.screen.width > viewport.width + 1) row.errors.push('布局视口大于设置宽度，请核对 viewport');
    if (opts.target && (box.x < -1 || box.x + box.width > row.screen.width + 1)) row.errors.push('目标横向越界');
    if (box.position === 'fixed' && (box.y < -1 || box.y + box.height > row.screen.height + 1)) row.errors.push('固定层纵向越界');
    if (box.height > Number(opts['max-height'])) row.errors.push('目标高度超限');
    if (opts.items) {
      const items = target.locator(opts.items);
      row.items = [];
      for (const item of await items.all()) row.items.push(await item.evaluate(measure));
      if (!row.items.length || (opts.count && row.items.length !== +opts.count)) row.errors.push('子项数量异常');
      if (row.items.some(item => !item.width || !item.height || item.height > Number(opts['max-item-height']))) row.errors.push('子项尺寸异常');
      if (row.items.length && box.scrollHeight > box.height + 1) {
        await items.last().scrollIntoViewIfNeeded();
        await items.last().tap({ trial: true });
        await snap(page, id, 'scroll');
      }
    }
    if (opts.close) {
      if (opts.close === 'escape') await page.keyboard.press('Escape');
      if (opts.close === 'toggle') await page.locator(opts.tap.at(-1)).tap();
      if (opts.close === 'outside') {
        const point = [[8, viewport.height/2], [viewport.width-8, viewport.height/2],
          [viewport.width/2, viewport.height-8]].find(([x,y]) =>
          x < box.x || x > box.x+box.width || y < box.y || y > box.y+box.height);
        requireOption(point, '没有可用的外部点击位置');
        const safe = await page.evaluate(([x,y]) => {
          const el = document.elementFromPoint(x,y);
          return el && !el.closest('a,button,input,select,textarea,summary,[role=button],[onclick]');
        },point);
        requireOption(safe, '外部点击位置有交互控件，改用 toggle 或 escape');
        await page.touchscreen.tap(...point);
      }
      await target.waitFor({ state: 'hidden' });
      await snap(page, id, 'closed');
    }
  } catch (error) {
    row.errors.push(error.message.slice(0, 400));
    await snap(page, id, 'error').catch(() => {});
  } finally { await context.close(); }
}

for (const engine of engines) {
  let browser;
  let channel = engine;
  try {
    try { browser = await pw[engine].launch(); }
    catch (error) {
      if (engine !== 'chromium' || !error.message.includes("Executable doesn't exist")) throw error;
      browser = await pw.chromium.launch({ channel: 'chrome' });
      channel = 'chrome';
    }
    for (const viewport of sizes) for (const theme of themes) {
      const id = [engine, viewport.width + 'x' + viewport.height, theme].join('-');
      const row = { id, channel, version: browser.version(), viewport, theme, errors: [] };
      results.push(row);
      await run(browser, row);
      console.log(id, row.target?.height, row.items?.map(i => i.height), row.errors.length ? row.errors : 'OK');
    }
  } catch (error) {
    results.push({ engine, errors: [error.message.slice(0, 500)] });
    console.error(engine, error.message.slice(0, 500));
  } finally { await browser?.close(); }
}
const passed = results.every(row => !row.errors.length);
await writeFile(join(output, 'report.json'), JSON.stringify({
  mode: 'Playwright mobile emulation', origin: url.origin, path: url.pathname,
  timestamp: new Date().toISOString(), passed, results
}, null, 2));
if (!passed) process.exitCode = 1;
