export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8085/?nocache=' + Date.now(), { waitUntil: 'networkidle' });
  return await page.evaluate(() => {
    return {
      hasVideoService: typeof window.videoEvidenceService,
      hasAlertService: typeof window.alertService,
      hasStorageService: typeof window.storageService,
      hasEmergencyTools: typeof window.emergencyTools,
    };
  });
}
