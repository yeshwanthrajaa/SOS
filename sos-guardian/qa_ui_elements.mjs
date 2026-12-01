export default async function run(page, ui) {
  await page.goto('http://127.0.0.1:8086/', { waitUntil: 'load' });
  // Add a test contact
  await page.evaluate(() => {
    window.localStorage.setItem('sos_guardian_contacts', JSON.stringify([
      { name: 'Emergency Test', phone: '+15551234567', countryCode: '+1', nationalNumber: '5551234567', relationship: 'Family' }
    ]));
  });
  await page.reload({ waitUntil: 'load' });

  // Check Settings elements
  const checks = await page.evaluate(async () => {
    const elSettings = document.getElementById('settingsScreen');
    const elToggleVideo = document.getElementById('toggleAutoVideoRecord');
    const elBtnRecordings = document.getElementById('btnOpenRecordings');
    const elRecordingsModal = document.getElementById('recordingsModal');
    const elLiveOverlay = document.getElementById('liveVideoOverlay');
    const elNotice = document.getElementById('countdownVideoNotice');

    return {
      hasToggleVideo: !!elToggleVideo,
      hasBtnRecordings: !!elBtnRecordings,
      hasRecordingsModal: !!elRecordingsModal,
      hasLiveOverlay: !!elLiveOverlay,
      hasNotice: !!elNotice,
      noticeDisplay: elNotice?.style?.display,
      liveOverlayDisplay: elLiveOverlay?.style?.display,
    };
  });

  return checks;
}
