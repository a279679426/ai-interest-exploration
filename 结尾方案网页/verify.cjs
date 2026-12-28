// Local visual QA. Requires Playwright; no page dependencies are installed.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://127.0.0.1:8765/', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const results = [];
  for (const [width, height] of [[1920,1080],[1280,720],[1366,768],[1440,900]]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(100);
    results.push(await page.evaluate(() => {
      const slide = document.querySelector('.slide').getBoundingClientRect();
      const outside = [...document.querySelectorAll('.slide *')].filter(el => {
        const r = el.getBoundingClientRect();
        return r.width && r.height && (r.left < slide.left - 1 || r.right > slide.right + 1 || r.top < slide.top - 1 || r.bottom > slide.bottom + 1);
      }).map(el => el.className || el.tagName);
      const examples = [...document.querySelectorAll('.tool, .folder-card')].map(el => ({text:el.textContent, overflow:el.scrollHeight > el.clientHeight + 1}));
      const demand = document.querySelector('.demand');
      const solution = document.querySelector('.solution');
      const matchingHeadlineSizes = getComputedStyle(demand).fontSize === getComputedStyle(solution).fontSize;
      const demandAboveSolution = demand.getBoundingClientRect().bottom < solution.getBoundingClientRect().top;
      const removedFooter = !document.querySelector('.takeaway');
      return { width:innerWidth, height:innerHeight, slideRatio:slide.width/slide.height, matchingHeadlineSizes, demandAboveSolution, removedFooter, pageOverflow:document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight, outside, examples };
    }));
  }
  await page.setViewportSize({ width:1920, height:1080 });
  await page.waitForTimeout(100);
  await page.screenshot({ path:path.join(__dirname,'视频结尾_1920x1080.png') });
  console.log(JSON.stringify({errors,results},null,2));
  await browser.close();
  if (errors.length || results.some(r => !r.matchingHeadlineSizes || !r.demandAboveSolution || !r.removedFooter || r.outside.length || r.pageOverflow || r.examples.some(e => e.overflow))) process.exitCode=1;
})();
