export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  const scriptInfos = await page.evaluate(() => {
    const scripts = Array.from(document.querySelectorAll('script[src]'));
    return scripts.map(s => ({
      src: s.src,
      readyState: s.readyState || null,
      error: s.error || null,
    }));
  });
  return { scriptInfos };
}
