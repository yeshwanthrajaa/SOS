export default async function run(page, ui) {
  const content = await page.evaluate(async () => {
    const res = await fetch('/js/video_evidence_service.js');
    return {
      status: res.status,
      textPreview: (await res.text()).substring(0, 100),
    };
  });
  return content;
}
