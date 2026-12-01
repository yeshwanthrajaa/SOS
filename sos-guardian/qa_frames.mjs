export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  return await page.evaluate(() => {
    return {
      frames: window.frames.length,
      location: window.location.href,
      windowPropKeys: Object.keys(window).filter(k => !k.startsWith('webkit') && !k.startsWith('on')),
    };
  });
}
