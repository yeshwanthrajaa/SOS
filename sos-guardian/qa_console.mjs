export default async function run(page, ui) {
  const consoleMessages = [];
  page.on('console', msg => {
    consoleMessages.push({ type: msg.type(), text: msg.text() });
  });
  page.on('pageerror', err => {
    consoleMessages.push({ type: 'pageerror', text: err.toString() });
  });

  await page.goto('http://127.0.0.1:8085/', { waitUntil: 'load' });
  await page.waitForTimeout(1000);

  return {
    consoleMessages,
  };
}
