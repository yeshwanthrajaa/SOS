export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  const scriptContent = await page.evaluate(async () => {
    const res = await fetch('/js/video_evidence_service.js');
    return {
      text: await res.text(),
    };
  });
  return { len: scriptContent.text.length, snippet: scriptContent.text.substring(0, 200) };
}
