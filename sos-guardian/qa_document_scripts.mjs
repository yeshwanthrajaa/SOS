export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  const scriptTags = await page.evaluate(() => {
    return Array.from(document.scripts).map(s => s.src);
  });
  return { scriptTags };
}
