export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  // Add contact
  await page.evaluate(() => {
    window.localStorage.setItem('sos_guardian_contacts', JSON.stringify([
      { name: 'John Doe', phone: '+15551234567', countryCode: '+1', nationalNumber: '5551234567', relationship: 'Family' }
    ]));
  });
  await page.reload({ waitUntil: 'load' });

  // Load scripts into context if needed and run alarm sequence
  const result = await page.evaluate(async () => {
    // Check if video service can be initialized
    const sUrls = [
      '/js/config.js',
      '/js/country_codes.js',
      '/js/storage_service.js',
      '/js/location_service.js',
      '/js/tap_detector.js',
      '/js/video_evidence_service.js',
      '/js/emergency_tools.js',
      '/js/alert_service.js',
      '/js/bluetooth_service.js',
      '/js/app.js',
    ];
    for (const u of sUrls) {
      const res = await fetch(u);
      const code = await res.text();
      new Function(code)();
    }

    // Now test videoEvidenceService directly
    const isSupported = window.videoEvidenceService.isSupported();

    // Test saving an emergency recording
    const dummy = {
      id: 'REC-TEST-99',
      incidentId: 'SOS-TEST',
      emergencyType: 'Crime Emergency',
      timestamp: new Date().toISOString(),
      displayTime: '10:30:00 AM',
      durationSec: 12,
      sizeBytes: 54321,
      mimeType: 'video/webm',
      fileName: 'sos-evidence-rec-test-99.webm',
      blob: new Blob(['dummy video audio stream bytes'], { type: 'video/webm' }),
    };

    await window.videoEvidenceService.saveRecording(dummy);
    const recordings = await window.videoEvidenceService.getAllRecordings();

    return {
      isSupported,
      recordingsLength: recordings.length,
      savedItem: recordings[0]?.id,
      emergencyType: recordings[0]?.emergencyType,
      duration: recordings[0]?.durationSec,
    };
  });

  return result;
}
