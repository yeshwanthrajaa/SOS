export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  await page.waitForTimeout(1000);
  const result = await page.evaluate(() => {
    return {
      windowVideoEvidenceService: typeof window.videoEvidenceService,
      windowAlertService: typeof window.alertService,
      windowStorageService: typeof window.storageService,
      windowEmergencyTools: typeof window.emergencyTools,
    };
  });
  return result;
}
