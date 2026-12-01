export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  const text = await page.evaluate(() => {
    return document.getElementById('tapFeedbackText')?.textContent;
  });
  return { tapFeedbackText: text };
}
