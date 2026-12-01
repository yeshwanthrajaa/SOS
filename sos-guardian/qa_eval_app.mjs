export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  const appStatus = await page.evaluate(async () => {
    try {
      const res = await fetch('/js/app.js');
      const code = await res.text();
      eval(code);
      return { appOk: true };
    } catch (e) {
      return { appError: e.stack || e.toString() };
    }
  });
  return { appStatus };
}
