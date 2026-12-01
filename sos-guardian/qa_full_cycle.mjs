export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  const result = await page.evaluate(async () => {
    // Load services into context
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

    // Set test contact
    window.localStorage.setItem('sos_guardian_contacts', JSON.stringify([
      { name: 'Alice Test', phone: '+15551234567', countryCode: '+1', nationalNumber: '5551234567', relationship: 'Family' }
    ]));

    // Start video recording
    const startRes = await window.videoEvidenceService.startRecording(window.EMERGENCY_TYPES.CRIME);
    const isRecBefore = window.videoEvidenceService.isRecording;

    // Build alert message
    const msg = window.alertService.buildEmergencyMessage(window.EMERGENCY_TYPES.CRIME, { available: true, latitude: 37.7749, longitude: -122.4194, mapUrl: 'https://maps.google.com', accuracy: 10 }, isRecBefore);

    // Stop recording
    const recRecord = await window.videoEvidenceService.stopRecording();
    const isRecAfter = window.videoEvidenceService.isRecording;

    // Check IndexedDB
    const all = await window.videoEvidenceService.getAllRecordings();

    return {
      startRes,
      isRecBefore,
      hasVideoInMessage: msg.includes('🎥 Video & Audio Evidence: Active recording initiated'),
      isRecAfter,
      recRecordId: recRecord?.id,
      recDuration: recRecord?.durationSec,
      totalRecordingsInDb: all.length,
    };
  });

  return result;
}
