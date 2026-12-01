export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  const inScope = await page.evaluate(async () => {
    // Inject a script that logs to an array on window
    window.SCRIPT_EXECUTED = [];
    return new Promise((resolve) => {
      const s = document.createElement('script');
      s.textContent = 'window.SCRIPT_EXECUTED.push("inline_ran");';
      document.body.appendChild(s);
      setTimeout(() => {
        resolve({
          array: window.SCRIPT_EXECUTED,
          hasVar: 'SCRIPT_EXECUTED' in window,
        });
      }, 50);
    });
  });
  return { inScope };
}
