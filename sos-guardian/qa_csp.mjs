export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  const csp = await page.evaluate(() => {
    const metaCsp = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
    return {
      metaCsp: metaCsp ? metaCsp.content : null,
    };
  });
  return { csp };
}
