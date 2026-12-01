export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  return await page.evaluate(() => {
    return {
      windowTapDetector: typeof window.TapDetector,
      windowStorageService: typeof window.storageService,
      windowVideoEvidenceService: typeof window.videoEvidenceService,
      windowAlertService: typeof window.alertService,
    };
  });
}
