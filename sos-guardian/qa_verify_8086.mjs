export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  await page.waitForTimeout(500);

  return await page.evaluate(() => {
    return {
      hasVideoService: typeof window.videoEvidenceService,
      hasAlertService: typeof window.alertService,
      hasStorageService: typeof window.storageService,
      hasEmergencyTools: typeof window.emergencyTools,
      hasTapDetector: typeof window.TapDetector,
      videoMethods: Object.getOwnPropertyNames(Object.getPrototypeOf(window.videoEvidenceService || {})),
    };
  });
}
