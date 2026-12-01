export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  const dynamicallyLoaded = await page.evaluate(async () => {
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = '/js/video_evidence_service.js';
      script.onload = () => {
        resolve({
          loaded: true,
          hasService: typeof window.videoEvidenceService,
        });
      };
      script.onerror = (e) => resolve({ loaded: false, error: 'onerror triggered' });
      document.body.appendChild(script);
    });
  });
  return { dynamicallyLoaded };
}
