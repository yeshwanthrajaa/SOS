export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  const inlineTest = await page.evaluate(async () => {
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.textContent = 'window.INLINE_TEST = "hello_world";';
      document.body.appendChild(script);
      resolve({ inlineVal: window.INLINE_TEST });
    });
  });
  return { inlineTest };
}
