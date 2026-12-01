export default async function run(page, ui) {
  return await page.evaluate(() => {
    const scripts = Array.from(document.querySelectorAll('script')).map(s => s.src);
    return {
      scripts,
      hasVideoService: typeof window.videoEvidenceService,
      hasAlertService: typeof window.alertService,
      keys: Object.keys(window).filter(k => k.includes('video') || k.includes('Video') || k.includes('sos') || k.includes('SOS')),
    };
  });
}
