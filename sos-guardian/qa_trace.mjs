export default async function run(page, ui) {
  const errors = [];
  page.on('console', m => errors.push({ type: m.type(), text: m.text() }));
  page.on('pageerror', e => errors.push({ type: 'pageerror', text: e.message }));
  page.on('requestfailed', req => errors.push({ type: 'requestfailed', url: req.url(), failure: req.failure() }));

  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(500);

  const evalTest = await page.evaluate(async () => {
    try {
      const resp = await fetch('http://127.0.0.1:8086/js/video_evidence_service.js');
      const text = await resp.text();
      new Function(text)();
      return { fetchAndEval: typeof window.videoEvidenceService };
    } catch (e) {
      return { evalError: e.toString() };
    }
  });

  return { errors, evalTest };
}
