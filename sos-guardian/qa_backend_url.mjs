export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  return await page.evaluate(() => {
    return {
      SOS_BACKEND_URL: window.SOS_BACKEND_URL,
      SOS_COUNTRY_CODES: typeof window.SOS_COUNTRY_CODES,
    };
  });
}
