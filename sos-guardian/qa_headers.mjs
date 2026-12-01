export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  const configRes = await page.evaluate(async () => {
    const res = await fetch('/js/config.js');
    return {
      status: res.status,
      headers: Object.fromEntries(res.headers.entries()),
      text: await res.text(),
    };
  });
  return { configRes };
}
