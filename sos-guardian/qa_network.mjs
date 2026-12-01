export default async function run(page, ui) {
  const failedResponses = [];
  page.on('response', resp => {
    if (!resp.ok()) {
      failedResponses.push({ url: resp.url(), status: resp.status() });
    }
  });
  await page.goto('http://127.0.0.1:8085/', { waitUntil: 'networkidle' });
  return {
    failedResponses,
    hasVideoService: await page.evaluate(() => typeof window.videoEvidenceService),
    hasAlertService: await page.evaluate(() => typeof window.alertService),
    hasEmergencyTools: await page.evaluate(() => typeof window.emergencyTools),
  };
}
