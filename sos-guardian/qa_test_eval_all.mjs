export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  const results = await page.evaluate(async () => {
    // Dynamically eval each script in order
    const scriptUrls = [
      '/js/config.js',
      '/js/country_codes.js',
      '/js/storage_service.js',
      '/js/location_service.js',
      '/js/tap_detector.js',
      '/js/video_evidence_service.js',
      '/js/emergency_tools.js',
      '/js/alert_service.js',
      '/js/bluetooth_service.js',
    ];

    const loadStatuses = [];
    for (const url of scriptUrls) {
      try {
        const res = await fetch(url);
        const code = await res.text();
        eval(code);
        loadStatuses.push({ url, ok: true });
      } catch (err) {
        loadStatuses.push({ url, ok: false, error: err.toString() });
      }
    }

    return {
      loadStatuses,
      hasVideoService: typeof window.videoEvidenceService,
      hasAlertService: typeof window.alertService,
      hasStorageService: typeof window.storageService,
    };
  });

  return results;
}
