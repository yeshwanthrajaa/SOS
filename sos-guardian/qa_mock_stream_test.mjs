export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  const result = await page.evaluate(async () => {
    // Inject scripts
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

    // Mock navigator.mediaDevices.getUserMedia with a canvas/audio stream
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 240;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(0, 0, 320, 240);
    const mockStream = canvas.captureStream(25);

    // Add audio track to stream via Web Audio
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const dest = audioCtx.createMediaStreamDestination();
    const osc = audioCtx.createOscillator();
    osc.connect(dest);
    osc.start();
    dest.stream.getAudioTracks().forEach(track => mockStream.addTrack(track));

    navigator.mediaDevices.getUserMedia = async () => mockStream;

    // Start recording
    const startRes = await window.videoEvidenceService.startRecording(window.EMERGENCY_TYPES.CRIME, 'SOS-TEST-MOCK');
    const isRecActive = window.videoEvidenceService.isRecording;

    // Wait 1.2s to capture video chunks
    await new Promise(r => setTimeout(r, 1200));

    // Verify buildEmergencyMessage includes video evidence flag
    const msgWithVideo = window.alertService.buildEmergencyMessage(
      window.EMERGENCY_TYPES.CRIME,
      { available: true, latitude: 37.7749, longitude: -122.4194, mapUrl: 'https://maps.google.com', accuracy: 10 },
      isRecActive
    );

    // Stop recording
    const record = await window.videoEvidenceService.stopRecording();

    // Check IndexedDB
    const recordings = await window.videoEvidenceService.getAllRecordings();

    // Clean up
    osc.stop();
    audioCtx.close();

    return {
      startRes,
      isRecActive,
      msgHasVideo: msgWithVideo.includes('🎥 Video & Audio Evidence: Active recording initiated'),
      recordId: record?.id,
      recordEmergencyType: record?.emergencyType,
      recordDuration: record?.durationSec,
      recordHasBlob: !!record?.blob,
      recordBlobSize: record?.blob?.size,
      recordingsInDb: recordings.length,
      dbSavedId: recordings[0]?.id,
    };
  });

  return result;
}
