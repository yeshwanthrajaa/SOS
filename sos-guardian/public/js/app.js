/**
 * SOS Guardian - Main Application Controller
 * Coordinates Tap Recognition, Location Services, Device Discovery,
 * Countdown Abort, Settings Management, and User Feedback.
 */

document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const elSosButton = document.getElementById('sosButton');
  const elTapBadge = document.getElementById('tapFeedbackBadge');
  const elTapText = document.getElementById('tapFeedbackText');
  const elTapDots = document.getElementById('tapDots');
  const elTestModeBanner = document.getElementById('testModeBanner');
  
  // Status Pills
  const elPillGps = document.getElementById('statusPillGps');
  const elPillContact = document.getElementById('statusPillContact');
  const elPillDevices = document.getElementById('statusPillDevices');

  // Overlays
  const elCountdownOverlay = document.getElementById('countdownOverlay');
  const elCountdownNumber = document.getElementById('countdownNumber');
  const elCountdownBanner = document.getElementById('countdownBanner');
  const elBtnCancelEmergency = document.getElementById('btnCancelEmergency');
  const elBtnSkipCountdown = document.getElementById('btnSkipCountdown');

  // Outcome Tracker Modal
  const elOutcomeModal = document.getElementById('outcomeModal');
  const elOutcomeTrackerList = document.getElementById('outcomeTrackerList');
  const elBtnCloseOutcome = document.getElementById('btnCloseOutcome');

  // Screens
  const elSettingsScreen = document.getElementById('settingsScreen');
  const elDevicesScreen = document.getElementById('devicesScreen');
  const elLogsScreen = document.getElementById('logsScreen');

  // Header buttons
  const elBtnOpenSettings = document.getElementById('btnOpenSettings');
  const elBtnOpenDevices = document.getElementById('btnOpenDevices');

  // Settings form elements
  const elContactName = document.getElementById('contactName');
  const elContactPhone = document.getElementById('contactPhone');
  const elContactCountryCode = document.getElementById('contactCountryCode');
  const elContactRel = document.getElementById('contactRelationship');
  const elEmergencyContactsList = document.getElementById('emergencyContactsList');
  const elBtnAddContact = document.getElementById('btnAddContact');
  const elBtnSavePreferences = document.getElementById('btnSavePreferences');
  const elTapWindowSlider = document.getElementById('tapWindowSlider');
  const elTapWindowVal = document.getElementById('tapWindowVal');
  const elCountdownSlider = document.getElementById('countdownSlider');
  const elCountdownVal = document.getElementById('countdownVal');
  const elDispatchToken = document.getElementById('dispatchToken');
  const elToggleTestMode = document.getElementById('toggleTestMode');
  const elToggleAudioAlert = document.getElementById('toggleAudioAlert');
  const elToggleAutoVideoRecord = document.getElementById('toggleAutoVideoRecord');
  const elToggleLocationTracking = document.getElementById('toggleLocationTracking');
  const elLocationTrackingStatus = document.getElementById('locationTrackingStatus');

  // Test Feature Buttons
  const elBtnTestSms = document.getElementById('btnTestSms');
  const elBtnTestWa = document.getElementById('btnTestWa');
  const elBtnTestCall = document.getElementById('btnTestCall');

  // Devices elements
  const elBtnScanBle = document.getElementById('btnScanBle');
  const elDevicesList = document.getElementById('devicesListContainer');

  // Video Recording & Evidence Vault Elements
  const elLiveVideoOverlay = document.getElementById('liveVideoOverlay');
  const elEmergencyLiveVideo = document.getElementById('emergencyLiveVideo');
  const elLiveVideoTimer = document.getElementById('liveVideoTimer');
  const elBtnStopVideoRecording = document.getElementById('btnStopVideoRecording');
  const elCountdownVideoNotice = document.getElementById('countdownVideoNotice');
  const elCountdownVideoText = document.getElementById('countdownVideoText');
  const elRecordingsModal = document.getElementById('recordingsModal');
  const elBtnOpenRecordings = document.getElementById('btnOpenRecordings');
  const elRecordingsList = document.getElementById('recordingsListContainer');
  const elBtnClearAllRecordings = document.getElementById('btnClearAllRecordings');
  const elActiveVideoPlayerContainer = document.getElementById('activeVideoPlayerContainer');
  const elRecordingsPlaybackVideo = document.getElementById('recordingsPlaybackVideo');
  const elActiveVideoTitle = document.getElementById('activeVideoTitle');
  const elBtnDownloadActiveVideo = document.getElementById('btnDownloadActiveVideo');
  const elBtnCloseActiveVideo = document.getElementById('btnCloseActiveVideo');
  let activePlayingRecord = null;

  // History logs list
  const elLogsList = document.getElementById('logsListContainer');
  const elBtnClearLogs = document.getElementById('btnClearLogs');

  // -------------------------------------------------------------
  // Initial State & Configuration Loading
  // -------------------------------------------------------------
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    })[char]);
  }

  function setGpsStatus(text, state = '') {
    const value = elPillGps.querySelector('.pill-value');
    value.textContent = text;
    value.className = `pill-value ${state}`;
  }

  function refreshStatusDisplay() {
    const contacts = window.storageService.getContacts();
    const settings = window.storageService.getSettings();
    const connectedDevices = window.bluetoothService.getConnectedCount();

    // Emergency Contact Status
    const contactValue = elPillContact.querySelector('.pill-value');
    contactValue.textContent = contacts.length ? `${contacts.length} Saved` : 'Not Set';
    contactValue.className = `pill-value ${contacts.length ? 'success' : 'danger'}`;
    elPillContact.title = contacts.length
      ? `Emergency contacts: ${contacts.map((contact) => contact.name).join(', ')}`
      : 'No emergency contacts configured';
    [elBtnTestSms, elBtnTestWa, elBtnTestCall].forEach((button) => {
      button.disabled = contacts.length === 0;
    });

    // Connected Devices Status
    elPillDevices.innerHTML = `
      <span class="pill-icon">📡</span>
      <span class="pill-title">Gadgets</span>
      <span class="pill-value ${connectedDevices > 0 ? 'success' : ''}">${connectedDevices} Connected</span>
    `;

    // Battery Status
    const elPillBattery = document.getElementById('statusPillBattery');
    const elBatteryVal = document.getElementById('pillBatteryVal');
    const elBatteryIcon = document.getElementById('batteryIcon');
    if (elPillBattery && elBatteryVal && window.emergencyTools) {
      const bInfo = window.emergencyTools.getBatteryInfo();
      if (bInfo.supported && bInfo.percentage !== null) {
        elBatteryVal.textContent = `${bInfo.percentage}%`;
        elBatteryVal.className = `pill-value ${bInfo.isLow ? 'danger' : 'success'}`;
        if (elBatteryIcon) {
          elBatteryIcon.textContent = bInfo.charging ? '⚡' : (bInfo.isLow ? '🪫' : '🔋');
        }
        elPillBattery.title = bInfo.detailedText;
      } else {
        elBatteryVal.textContent = 'Active';
        elBatteryVal.className = 'pill-value success';
        elPillBattery.title = 'Device Power Monitor';
      }
    }

    // Test Mode Banner
    if (settings.testMode) {
      elTestModeBanner.classList.add('active');
    } else {
      elTestModeBanner.classList.remove('active');
    }
  }

  // Monitor Location Status
  function updateLocationStatus() {
    if (window.locationService.isWatching) {
      setGpsStatus('Tracking', 'success');
    } else {
      setGpsStatus('On SOS', 'warning');
    }
  }

  function stopLocationTracking() {
    window.locationService.stopWatching();
    window.storageService.saveSettings({ locationTrackingEnabled: false });
    elToggleLocationTracking.checked = false;
    elLocationTrackingStatus.textContent = 'Location tracking is off. Location is requested only when an SOS is triggered.';
    updateLocationStatus();
  }

  function startLocationTracking() {
    elLocationTrackingStatus.textContent = 'Waiting for location permission and GPS fix...';
    elToggleLocationTracking.checked = true;
    window.storageService.saveSettings({ locationTrackingEnabled: true });

    const started = window.locationService.startWatching(
      (location) => {
        elLocationTrackingStatus.textContent = `Tracking while the app is open. Last fix: ${new Date(location.timestamp).toLocaleTimeString()} (±${location.accuracy}m).`;
        setGpsStatus(`Tracking (±${location.accuracy}m)`, 'success');
      },
      (error) => {
        window.locationService.stopWatching();
        window.storageService.saveSettings({ locationTrackingEnabled: false });
        elToggleLocationTracking.checked = false;
        elLocationTrackingStatus.textContent = `Tracking stopped: ${error.message}`;
        setGpsStatus('Unavailable', 'warning');
      }
    );

    if (!started) {
      window.storageService.saveSettings({ locationTrackingEnabled: false });
      elToggleLocationTracking.checked = false;
      updateLocationStatus();
    }
  }

  // -------------------------------------------------------------
  // Multi-Tap Sequence Recognition Engine Setup
  // -------------------------------------------------------------
  const settings = window.storageService.getSettings();
  const tapDetector = new window.TapDetector(elSosButton, {
    tapWindowMs: settings.tapWindowMs || 850,

    // Real-time tap progression callback
    onTapProgress: (count, predicted) => {
      elTapBadge.style.opacity = '1';
      elTapBadge.style.transform = 'scale(1.08)';

      if (count === 1) {
        elTapText.textContent = `Tap 1/3: Crime Emergency`;
        elTapDots.innerHTML = `
          <div class="tap-dot active-1"></div>
          <div class="tap-dot"></div>
          <div class="tap-dot"></div>
        `;
      } else if (count === 2) {
        elTapText.textContent = `Tap 2/3: Medical Emergency`;
        elTapDots.innerHTML = `
          <div class="tap-dot active-2"></div>
          <div class="tap-dot active-2"></div>
          <div class="tap-dot"></div>
        `;
      } else if (count >= 3) {
        elTapText.textContent = `Tap 3/3: Fire Emergency`;
        elTapDots.innerHTML = `
          <div class="tap-dot active-3"></div>
          <div class="tap-dot active-3"></div>
          <div class="tap-dot active-3"></div>
        `;
      }
    },

    // Reset indicator after window expires without triggering
    onWindowReset: () => {
      setTimeout(() => {
        elTapBadge.style.opacity = '0.75';
        elTapBadge.style.transform = 'scale(1)';
        elTapText.textContent = 'Ready (Tap 1x, 2x, or 3x)';
        elTapDots.innerHTML = `
          <div class="tap-dot"></div>
          <div class="tap-dot"></div>
          <div class="tap-dot"></div>
        `;
      }, 350);
    },

    // Trigger finalized emergency sequence
    onEmergencyTriggered: (emergencyType, tapCount) => {
      initiateEmergencyFlow(emergencyType);
    },
  });

  // -------------------------------------------------------------
  // Emergency Workflow Execution
  // -------------------------------------------------------------
  let currentTargetEmergency = null;

  function initiateEmergencyFlow(emergencyType) {
    if (window.storageService.getContacts().length === 0) {
      alert('Add at least one real emergency contact in Settings before triggering an alert.');
      return;
    }

    currentTargetEmergency = emergencyType;
    tapDetector.lock();

    const currentSettings = window.storageService.getSettings();
    const countdownSecs = currentSettings.countdownSeconds;

    // Start video & audio recording immediately when alarm initiates if enabled
    if (currentSettings.autoVideoRecord !== false && window.videoEvidenceService) {
      window.videoEvidenceService.startRecording(emergencyType).then((res) => {
        if (res && res.success) {
          if (elCountdownVideoNotice) elCountdownVideoNotice.style.display = 'inline-flex';
          if (elLiveVideoOverlay) elLiveVideoOverlay.style.display = 'block';
        }
      });
    }

    // Show countdown abort screen if enabled
    if (countdownSecs > 0) {
      elCountdownOverlay.classList.add('active');

      // Style banner
      elCountdownBanner.className = `alert-type-banner ${emergencyType.id}`;
      elCountdownBanner.textContent = `⚠️ ${emergencyType.label} Detected (${emergencyType.code})`;

      window.alertService.startCountdown({
        emergencyType,
        seconds: countdownSecs,
        onTick: (remaining) => {
          elCountdownNumber.textContent = remaining;
        },
        onCancelled: () => {
          elCountdownOverlay.classList.remove('active');
          if (elCountdownVideoNotice) elCountdownVideoNotice.style.display = 'none';
          tapDetector.unlock();
          console.log('Emergency cancelled by user.');

          // If false alarm was cancelled during countdown, safely stop camera recording
          if (window.videoEvidenceService && window.videoEvidenceService.isRecording) {
            window.videoEvidenceService.stopRecording().then((record) => {
              if (window.emergencyTools) {
                window.emergencyTools.showToast('Evidence recording stopped & saved in vault.', 'info');
              }
            });
          }
        },
        onConfirmed: () => {
          elCountdownOverlay.classList.remove('active');
          if (elCountdownVideoNotice) elCountdownVideoNotice.style.display = 'none';
          executeEmergencyDispatch(emergencyType);
        },
      });
    } else {
      // Direct execution without countdown
      executeEmergencyDispatch(emergencyType);
    }
  }

  // Cancel emergency button click
  elBtnCancelEmergency.addEventListener('click', () => {
    window.alertService.abortActiveAlert();
  });

  // Skip countdown button click
  elBtnSkipCountdown.addEventListener('click', () => {
    window.alertService.cancelCountdown();
    elCountdownOverlay.classList.remove('active');
    if (elCountdownVideoNotice) elCountdownVideoNotice.style.display = 'none';
    if (currentTargetEmergency) {
      executeEmergencyDispatch(currentTargetEmergency);
    }
  });

  // Dispatch emergency sequence and show outcome tracker
  async function executeEmergencyDispatch(emergencyType) {
    elOutcomeModal.classList.add('active');
    elOutcomeTrackerList.innerHTML = '<div style="text-align:center; padding: 20px;">Preparing emergency alert sequence...</div>';

    await window.alertService.executeAlertSequence({
      emergencyType,
      onActionUpdate: (report) => {
        renderOutcomeReport(report);
      },
    });

    tapDetector.unlock();
    refreshStatusDisplay();
  }

  function renderOutcomeReport(report) {
    let html = '';

    report.steps.forEach((step) => {
      let badgeClass = step.status.toLowerCase();
      let badgeText = step.status;

      if (step.status === 'COMPLETED') badgeText = '✓ Verified';
      if (step.status === 'LAUNCHED') badgeText = '↗ Intent Launched';
      if (step.status === 'FALLBACK') badgeText = '⚠ Fallback';
      if (step.status === 'TEST_SIMULATED') badgeText = '🧪 Test Mode';
      html += `
        <div class="tracker-item">
          <div class="tracker-item-head">
            <span class="tracker-name">${escapeHtml(step.name)}</span>
            <span class="tracker-badge ${escapeHtml(badgeClass)}">${escapeHtml(badgeText)}</span>
          </div>
          <div class="tracker-details">${escapeHtml(step.details)}</div>
          ${step.link ? `<a class="tracker-link" href="${escapeHtml(step.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(step.linkLabel || 'Open / Send Message')} &rarr;</a>` : ''}
        </div>
      `;
    });

    elOutcomeTrackerList.innerHTML = html;
  }

  elBtnCloseOutcome.addEventListener('click', () => {
    elOutcomeModal.classList.remove('active');
  });

  // -------------------------------------------------------------
  // Settings & Emergency Contact Management
  // -------------------------------------------------------------
  function renderEmergencyContacts() {
    const contacts = window.storageService.getContacts();
    elEmergencyContactsList.replaceChildren();

    contacts.forEach((contact, index) => {
      const row = document.createElement('tr');
      const priorityCell = document.createElement('td');
      priorityCell.textContent = index === 0 ? `${index + 1} · First` : String(index + 1);

      const nameCell = document.createElement('td');
      nameCell.textContent = contact.name;

      const phoneCell = document.createElement('td');
      phoneCell.className = 'contacts-phone';
      const separatedNumber = contact.countryCode && contact.nationalNumber
        ? `${contact.countryCode} ${contact.nationalNumber}`
        : contact.phone;
      phoneCell.textContent = separatedNumber;

      const relationshipCell = document.createElement('td');
      relationshipCell.textContent = contact.relationship || '—';

      const actions = document.createElement('div');
      actions.className = 'saved-contact-actions';
      if (index > 0) {
        const makeFirst = document.createElement('button');
        makeFirst.type = 'button';
        makeFirst.className = 'contact-make-primary';
        makeFirst.textContent = 'Set as first';
        makeFirst.dataset.phone = contact.phone;
        makeFirst.title = `Contact ${contact.name} first`;
        actions.appendChild(makeFirst);
      }

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'saved-contact-remove';
      remove.textContent = 'Remove';
      remove.dataset.phone = contact.phone;
      remove.title = `Remove ${contact.name}`;
      actions.appendChild(remove);

      const actionsCell = document.createElement('td');
      actionsCell.appendChild(actions);
      row.append(priorityCell, nameCell, phoneCell, relationshipCell, actionsCell);
      elEmergencyContactsList.appendChild(row);
    });

    if (contacts.length === 0) {
      const emptyRow = document.createElement('tr');
      const emptyState = document.createElement('td');
      emptyState.colSpan = 5;
      emptyState.className = 'contacts-empty';
      emptyState.textContent = 'No emergency contacts saved.';
      emptyRow.appendChild(emptyState);
      elEmergencyContactsList.appendChild(emptyRow);
    }
  }

  function loadSettingsIntoForm() {
    const settings = window.storageService.getSettings();

    elContactName.value = '';
    elContactPhone.value = '';
    elContactCountryCode.value = '';
    elContactRel.value = '';
    renderEmergencyContacts();

    elTapWindowSlider.value = settings.tapWindowMs;
    elTapWindowVal.textContent = `${settings.tapWindowMs} ms`;

    elCountdownSlider.value = settings.countdownSeconds;
    elCountdownVal.textContent = `${settings.countdownSeconds} s`;

    elToggleTestMode.checked = settings.testMode;
    elDispatchToken.value = settings.dispatchToken || '';
    elToggleAudioAlert.checked = settings.audioAlert;
    if (elToggleAutoVideoRecord) {
      elToggleAutoVideoRecord.checked = settings.autoVideoRecord !== false;
    }
    elToggleLocationTracking.checked = settings.locationTrackingEnabled;
    elLocationTrackingStatus.textContent = window.locationService.isWatching
      ? 'Location tracking is active while the app is open. Location stays on this device until an SOS alert.'
      : settings.locationTrackingEnabled
        ? 'Waiting for a fresh location fix...'
        : 'Location tracking is off. Location is requested only when an SOS is triggered.';
  }

  elBtnOpenSettings.addEventListener('click', () => {
    loadSettingsIntoForm();
    elSettingsScreen.classList.add('active');
  });

  document.querySelectorAll('.btn-close-overlay').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const targetId = btn.getAttribute('data-target');
      if (targetId) {
        document.getElementById(targetId)?.classList.remove('active');
      }
    });
  });

  elBtnAddContact.addEventListener('click', () => {
    const rawPhone = elContactPhone.value.trim();
    const selectedCountry = (window.SOS_COUNTRY_CODES || [])
      .find((country) => country.iso === elContactCountryCode.value);
    if (!selectedCountry) {
      alert('Select a country calling code.');
      return;
    }

    const validation = window.storageService.validatePhoneNumber(selectedCountry.dialCode, rawPhone);

    if (!validation.valid) {
      alert(`Invalid Phone Number: ${validation.error}`);
      return;
    }

    try {
      window.storageService.addContact({
        name: elContactName.value,
        countryCode: validation.countryCode,
        countryIso: selectedCountry.iso,
        nationalNumber: validation.nationalNumber,
        relationship: elContactRel.value,
      });
    } catch (error) {
      alert(`Could not save contact: ${error.message}`);
      return;
    }

    elContactName.value = '';
    elContactPhone.value = '';
    elContactCountryCode.value = '';
    elContactRel.value = '';
    renderEmergencyContacts();
    refreshStatusDisplay();
  });

  elBtnSavePreferences.addEventListener('click', () => {
    // Save slider settings
    const updated = window.storageService.saveSettings({
      tapWindowMs: Number(elTapWindowSlider.value),
      countdownSeconds: Number(elCountdownSlider.value),
      dispatchToken: elDispatchToken.value.trim(),
      testMode: elToggleTestMode.checked,
      audioAlert: elToggleAudioAlert.checked,
      autoVideoRecord: elToggleAutoVideoRecord ? elToggleAutoVideoRecord.checked : true,
      locationTrackingEnabled: elToggleLocationTracking.checked,
    });

    tapDetector.setTapWindow(updated.tapWindowMs);
    refreshStatusDisplay();

    alert('Preferences saved on this device.');
    elSettingsScreen.classList.remove('active');
  });

  elEmergencyContactsList.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const makeFirstButton = event.target.closest('.contact-make-primary');
    if (makeFirstButton) {
      window.storageService.moveContactToFirst(makeFirstButton.dataset.phone);
      renderEmergencyContacts();
      refreshStatusDisplay();
      return;
    }

    const removeButton = event.target.closest('.saved-contact-remove');
    if (!removeButton) return;
    const removed = window.storageService.removeContact(removeButton.dataset.phone);
    if (!removed) {
      alert('That contact could not be removed.');
      return;
    }
    renderEmergencyContacts();
    refreshStatusDisplay();
  });

  elToggleLocationTracking.addEventListener('change', () => {
    if (elToggleLocationTracking.checked) {
      startLocationTracking();
    } else {
      stopLocationTracking();
    }
  });

  window.addEventListener('pagehide', () => {
    window.locationService.stopWatching();
  });
  window.addEventListener('pageshow', () => {
    if (window.storageService.getSettings().locationTrackingEnabled && !window.locationService.isWatching) {
      startLocationTracking();
    }
  });

  elTapWindowSlider.addEventListener('input', (e) => {
    elTapWindowVal.textContent = `${e.target.value} ms`;
  });

  elCountdownSlider.addEventListener('input', (e) => {
    elCountdownVal.textContent = `${e.target.value} s`;
  });

  // Feature safe-testing buttons
  elBtnTestSms.addEventListener('click', () => {
    window.alertService.testSmsFeature();
  });

  elBtnTestWa.addEventListener('click', async () => {
    try {
      const result = await window.alertService.testWhatsAppFeature();
      alert(`Twilio accepted the WhatsApp test message for ${result.contact.name} (status: ${result.status}). Delivery may take time.`);
    } catch (error) {
      alert(`WhatsApp test failed: ${error.message}`);
    }
  });

  elBtnTestCall.addEventListener('click', () => {
    window.alertService.testDialerFeature();
  });

  // -------------------------------------------------------------
  // Nearby Devices & Gadget Discovery UI  (split: paired / unpaired)
  // -------------------------------------------------------------
  const elPairedContainer   = document.getElementById('pairedDevicesContainer');
  const elUnpairedContainer = document.getElementById('unpairedDevicesContainer');
  const elPairedCount       = document.getElementById('pairedCount');
  const elUnpairedCount     = document.getElementById('unpairedCount');

  /** Build one device-card HTML string */
  function _buildDeviceCard(dev, isPaired) {
    const isConnected  = dev.status === 'connected';
    const isConnecting = dev.status === 'connecting';
    const batteryDisplay = (dev.batteryLevel !== null && dev.batteryLevel !== undefined)
      ? `\uD83D\uDD0B ${dev.batteryLevel}%` : '\uD83D\uDD0B N/A';
    const icon = dev.categoryIcon || '\uD83D\uDCE1';
    const safeId       = escapeHtml(dev.id);
    const safeName     = escapeHtml(dev.name);
    const safeDesc     = escapeHtml(dev.description || dev.categoryLabel || 'Bluetooth Device');
    const safeLastSeen = escapeHtml(dev.lastSeen || 'Unknown');
    const safeStatus   = escapeHtml(isConnecting ? 'CONNECTING\u2026' : (dev.status || 'unpaired').toUpperCase());
    const badgeClass   = isConnected ? 'completed' : isConnecting ? 'in_progress' : isPaired ? 'fallback' : 'pending';
    const actionsHtml  = isPaired
      ? `<button class="btn-device-toggle ${isConnected ? 'connected' : ''}" data-device-id="${safeId}">
           ${isConnected ? 'Disconnect' : isConnecting ? 'Connecting\u2026' : 'Connect'}
         </button>
         ${isConnected ? `<button class="btn-simulate-trigger" data-device-id="${safeId}" title="Simulate Hardware Click">Trigger SOS</button>` : ''}
         <button class="btn-device-forget" data-device-id="${safeId}" title="Remove device">Unpair</button>`
      : `<button class="btn-pair-unpaired" data-device-id="${safeId}">Pair &amp; Connect</button>`;
    return `
      <div class="device-card ${isConnected ? 'device-card-connected' : ''}">
        <div class="device-header">
          <div style="display:flex;align-items:flex-start;gap:10px;">
            <span style="font-size:24px;line-height:1;">${icon}</span>
            <div>
              <div class="device-title">${safeName}</div>
              <div class="device-subtitle">${safeDesc}</div>
            </div>
          </div>
          <span class="tracker-badge ${badgeClass}">${safeStatus}</span>
        </div>
        <div class="device-meta-row">
          <span>\uD83D\uDCF6 ${dev.rssi ? dev.rssi + ' dBm' : 'N/A'}</span>
          <span>${batteryDisplay}</span>
          <span>\u23F1 ${safeLastSeen}</span>
        </div>
        <div class="device-actions">${actionsHtml}</div>
      </div>`;
  }

  /** Attach event listeners to device cards inside a container */
  function _attachDeviceListeners(container) {
    container.querySelectorAll('.btn-device-toggle').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await window.bluetoothService.toggleConnection(btn.getAttribute('data-device-id'));
      });
    });
    container.querySelectorAll('.btn-device-forget').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-device-id');
        if (confirm('Unpair and remove this Bluetooth device from SOS Guardian?')) {
          await window.bluetoothService.forgetDevice(id);
        }
      });
    });
    container.querySelectorAll('.btn-simulate-trigger').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.bluetoothService.simulateHardwareTrigger(btn.getAttribute('data-device-id'), 1);
      });
    });
    container.querySelectorAll('.btn-pair-unpaired').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-device-id');
        try {
          const dev = await window.bluetoothService.pairUnpairedDevice(id);
          if (dev && window.emergencyTools) window.emergencyTools.showToast(`Paired: ${dev.name}`, 'success');
        } catch (err) {
          if (window.emergencyTools) window.emergencyTools.showToast(err.message, 'warning', 5000);
        }
      });
    });
  }

  function renderDevicesList() {
    const paired   = window.bluetoothService.getPairedDevices   ? window.bluetoothService.getPairedDevices()   : [];
    const unpaired = window.bluetoothService.getUnpairedDevices ? window.bluetoothService.getUnpairedDevices() : [];
    if (elPairedCount)   elPairedCount.textContent   = paired.length;
    if (elUnpairedCount) elUnpairedCount.textContent = unpaired.length;
    if (elPairedContainer) {
      if (paired.length === 0) {
        elPairedContainer.innerHTML = `<div class="devices-empty-state" style="padding:14px 0 6px;">
          <div style="font-size:28px;margin-bottom:6px;">\uD83D\uDD17</div>
          <div style="font-size:13px;font-weight:700;color:var(--text-primary);margin-bottom:4px;">No Paired Devices</div>
          <div style="font-size:12px;color:var(--text-secondary);line-height:1.4;max-width:290px;margin:0 auto;">
            Tap <strong>"Scan &amp; Pair Nearby Device"</strong> above to grant permission to a phone, tablet, laptop, watch, or fob.
          </div></div>`;
      } else {
        elPairedContainer.innerHTML = paired.map((d) => _buildDeviceCard(d, true)).join('');
        _attachDeviceListeners(elPairedContainer);
      }
    }
    if (elUnpairedContainer) {
      if (unpaired.length === 0) {
        elUnpairedContainer.innerHTML = `<div class="devices-empty-state" style="padding:14px 0 6px;">
          <div style="font-size:28px;margin-bottom:6px;">\uD83D\uDCF6</div>
          <div style="font-size:13px;font-weight:700;color:var(--text-primary);margin-bottom:4px;">No Nearby Devices Detected</div>
          <div style="font-size:12px;color:var(--text-secondary);line-height:1.4;max-width:290px;margin:0 auto;">
            Tap <strong>"Live Scan Unpaired Devices"</strong> to start a background BLE scan. Make sure other devices have Bluetooth visible.
          </div></div>`;
      } else {
        elUnpairedContainer.innerHTML = unpaired.map((d) => _buildDeviceCard(d, false)).join('');
        _attachDeviceListeners(elUnpairedContainer);
      }
    }
  }

  elBtnOpenDevices.addEventListener('click', () => {
    renderDevicesList();
    elDevicesScreen.classList.add('active');
  });

  elPillDevices?.addEventListener('click', () => {
    renderDevicesList();
    elDevicesScreen.classList.add('active');
  });

  elPillContact?.addEventListener('click', () => {
    loadSettingsIntoForm();
    elSettingsScreen.classList.add('active');
  });

  elPillGps?.addEventListener('click', () => {
    const loc = window.locationService.lastKnownLocation;
    if (loc && loc.available && window.emergencyTools) {
      window.emergencyTools.showToast(`GPS Fix: ${loc.latitude}, ${loc.longitude} (±${loc.accuracy}m)`, 'success', 4000);
    } else {
      elSettingsScreen.classList.add('active');
    }
  });

  document.getElementById('statusPillBattery')?.addEventListener('click', () => {
    if (window.emergencyTools) {
      const bInfo = window.emergencyTools.getBatteryInfo();
      window.emergencyTools.showToast(bInfo.detailedText || 'Battery health normal', bInfo.isLow ? 'warning' : 'info');
    }
  });

  const elTxtScanBle = document.getElementById('txtScanBle');
  const elToggleBleDemo = document.getElementById('toggleBleDemo');

  elToggleBleDemo?.addEventListener('change', (e) => {
    window.bluetoothService.setDemoMode(e.target.checked);
  });

  elBtnScanBle.addEventListener('click', async () => {
    try {
      if (elTxtScanBle) elTxtScanBle.textContent = 'Scanning Real Devices...';
      const dev = await window.bluetoothService.scanForRealDevice();
      if (dev) {
        if (window.emergencyTools) {
          window.emergencyTools.showToast(`Connected to real device: ${dev.name}`, 'success');
        } else {
          alert(`Discovered & paired real device: ${dev.name}`);
        }
      }
    } catch (err) {
      if (window.emergencyTools) {
        window.emergencyTools.showToast(err.message, 'warning', 5000);
      } else {
        alert(`Bluetooth discovery notice: ${err.message}`);
      }
    } finally {
      if (elTxtScanBle) elTxtScanBle.textContent = 'Scan & Connect Real Bluetooth Device';
      renderDevicesList();
      refreshStatusDisplay();
    }
  });

  window.addEventListener('sos:devices_updated', () => {
    renderDevicesList();
    refreshStatusDisplay();
  });

  // -------------------------------------------------------------
  // Passive BLE Scan (Live Scan Unpaired Devices)
  // -------------------------------------------------------------
  const elBtnPassiveScanBle  = document.getElementById('btnPassiveScanBle');
  const elTxtPassiveScanBle  = document.getElementById('txtPassiveScanBle');
  const elPassiveScanStatus  = document.getElementById('passiveScanStatus');
  const elBtnStopPassiveScan = document.getElementById('btnStopPassiveScan');

  elBtnPassiveScanBle?.addEventListener('click', async () => {
    if (elTxtPassiveScanBle) elTxtPassiveScanBle.textContent = 'Starting Scan…';
    try {
      const result = await window.bluetoothService.startPassiveScan();
      if (result && result.started) {
        if (elPassiveScanStatus) elPassiveScanStatus.style.display = 'flex';
        if (elTxtPassiveScanBle) elTxtPassiveScanBle.textContent = 'Scanning…';
      } else {
        const reason = (result && result.reason) || 'Live scan not supported on this browser. Enable chrome://flags/#enable-experimental-web-platform-features in Chrome.';
        if (window.emergencyTools) {
          window.emergencyTools.showToast(reason, 'warning', 7000);
        } else {
          alert(reason);
        }
        if (elTxtPassiveScanBle) elTxtPassiveScanBle.textContent = 'Live Scan Unpaired Devices';
      }
    } catch (err) {
      const msg = err.message || 'Passive scan failed.';
      if (window.emergencyTools) {
        window.emergencyTools.showToast(msg, 'warning', 6000);
      } else {
        alert(msg);
      }
      if (elTxtPassiveScanBle) elTxtPassiveScanBle.textContent = 'Live Scan Unpaired Devices';
    }
  });

  elBtnStopPassiveScan?.addEventListener('click', () => {
    window.bluetoothService.stopPassiveScan && window.bluetoothService.stopPassiveScan();
    if (elPassiveScanStatus) elPassiveScanStatus.style.display = 'none';
    if (elTxtPassiveScanBle) elTxtPassiveScanBle.textContent = 'Live Scan Unpaired Devices';
  });

  // Listen for hardware triggers from smartwatches or BLE panic buttons
  window.addEventListener('sos:hardware_trigger', (e) => {
    const { device, tapCount } = e.detail;
    alert(`[REMOTE HARDWARE SOS RECEIVED]\nDevice: ${device.name}\nClicks: ${tapCount}`);
    const emergency = tapCount === 2 ? window.EMERGENCY_TYPES.MEDICAL : tapCount === 3 ? window.EMERGENCY_TYPES.FIRE : window.EMERGENCY_TYPES.CRIME;
    initiateEmergencyFlow(emergency);
  });

  // -------------------------------------------------------------
  // Legend Badges Click to Trigger Direct Emergency
  // -------------------------------------------------------------
  document.querySelectorAll('.mode-badge').forEach((badge) => {
    badge.addEventListener('click', () => {
      const mode = badge.getAttribute('data-mode');
      if (mode === 'crime') initiateEmergencyFlow(window.EMERGENCY_TYPES.CRIME);
      if (mode === 'medical') initiateEmergencyFlow(window.EMERGENCY_TYPES.MEDICAL);
      if (mode === 'fire') initiateEmergencyFlow(window.EMERGENCY_TYPES.FIRE);
    });
  });

  // -------------------------------------------------------------
  // Incident History Screen
  // -------------------------------------------------------------
  function renderLogs() {
    const logs = window.storageService.getLogs();
    if (logs.length === 0) {
      elLogsList.innerHTML = `<div style="text-align:center; padding: 20px; color: var(--text-muted);">No emergency incidents logged.</div>`;
      return;
    }

    let html = '';
    logs.forEach((log) => {
      html += `
        <div class="tracker-item" style="margin-bottom: 8px;">
          <div class="tracker-item-head">
            <span class="tracker-name">${escapeHtml(log.type)} ${log.testMode ? '(Test Mode)' : ''}</span>
            <span class="tracker-badge completed">${escapeHtml(log.displayTime)}</span>
          </div>
          <div class="tracker-details">
            ID: ${escapeHtml(log.id)}<br>
            ${log.location ? `Coords: ${log.location.lat}, ${log.location.lng}` : 'GPS: Unavailable'}
            ${log.recordingId ? `<br><span style="color: #60A5FA;">🎥 Video Evidence Attached</span>` : ''}
          </div>
        </div>
      `;
    });
    elLogsList.innerHTML = html;
  }

  document.getElementById('btnOpenLogs')?.addEventListener('click', () => {
    renderLogs();
    elLogsScreen.classList.add('active');
  });

  elBtnClearLogs?.addEventListener('click', () => {
    if (confirm('Clear all local emergency incident logs?')) {
      window.storageService.clearLogs();
      renderLogs();
    }
  });

  // -------------------------------------------------------------
  // Video Evidence Recording & Vault Controller
  // -------------------------------------------------------------
  function formatBytes(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  async function renderRecordingsList() {
    if (!window.videoEvidenceService) return;
    const recordings = await window.videoEvidenceService.getAllRecordings();

    if (recordings.length === 0) {
      elRecordingsList.innerHTML = `
        <div style="text-align:center; padding: 30px 16px; color: var(--text-muted);">
          <div style="font-size: 32px; margin-bottom: 8px;">📹</div>
          <div style="font-weight: 700; color: var(--text-primary); margin-bottom: 4px;">No Evidence Clips Recorded Yet</div>
          <div style="font-size: 12px; line-height: 1.4;">Video and audio will automatically be captured and saved here whenever an SOS alert or alarm is initiated.</div>
        </div>
      `;
      return;
    }

    let html = '';
    recordings.forEach((rec) => {
      const durationMins = Math.floor(rec.durationSec / 60);
      const durationSecs = String(rec.durationSec % 60).padStart(2, '0');
      const durationStr = `${durationMins}:${durationSecs}`;

      html += `
        <div class="recording-item" data-rec-id="${escapeHtml(rec.id)}">
          <div class="recording-item-head">
            <span class="recording-item-title">
              <span>📹</span>
              <span>${escapeHtml(rec.emergencyType || 'Emergency Alert')}</span>
            </span>
            <span class="recording-item-badge">${durationStr}</span>
          </div>
          <div class="recording-item-meta">
            Recorded: ${escapeHtml(rec.displayTime)} · ${new Date(rec.timestamp).toLocaleDateString()}<br>
            Size: ${formatBytes(rec.sizeBytes)} · Format: ${escapeHtml(rec.mimeType.split(';')[0])}
          </div>
          <div class="recording-item-actions">
            <button class="btn-recording-action primary btn-play-rec" data-rec-id="${escapeHtml(rec.id)}">
              ▶ Play Clip
            </button>
            <button class="btn-recording-action btn-download-rec" data-rec-id="${escapeHtml(rec.id)}">
              ⬇ Download
            </button>
            <button class="btn-recording-action danger btn-delete-rec" data-rec-id="${escapeHtml(rec.id)}" title="Delete Clip">
              ✕
            </button>
          </div>
        </div>
      `;
    });

    elRecordingsList.innerHTML = html;
  }

  // Open recordings vault modal
  elBtnOpenRecordings?.addEventListener('click', () => {
    renderRecordingsList();
    elRecordingsModal?.classList.add('active');
  });

  // Handle Play, Download, Delete inside Recordings List
  elRecordingsList?.addEventListener('click', async (e) => {
    const playBtn = e.target.closest('.btn-play-rec');
    if (playBtn) {
      const recId = playBtn.getAttribute('data-rec-id');
      const rec = await window.videoEvidenceService.getRecordingById(recId);
      if (rec && rec.blob) {
        activePlayingRecord = rec;
        if (elActiveVideoTitle) {
          elActiveVideoTitle.textContent = `Evidence Clip: ${rec.emergencyType} (${rec.displayTime})`;
        }
        if (elRecordingsPlaybackVideo) {
          if (elRecordingsPlaybackVideo.src) URL.revokeObjectURL(elRecordingsPlaybackVideo.src);
          elRecordingsPlaybackVideo.src = URL.createObjectURL(rec.blob);
          elRecordingsPlaybackVideo.play().catch(() => {});
        }
        if (elActiveVideoPlayerContainer) {
          elActiveVideoPlayerContainer.style.display = 'block';
        }
      }
      return;
    }

    const dlBtn = e.target.closest('.btn-download-rec');
    if (dlBtn) {
      const recId = dlBtn.getAttribute('data-rec-id');
      const rec = await window.videoEvidenceService.getRecordingById(recId);
      if (rec) {
        window.videoEvidenceService.downloadRecording(rec);
      }
      return;
    }

    const delBtn = e.target.closest('.btn-delete-rec');
    if (delBtn) {
      const recId = delBtn.getAttribute('data-rec-id');
      if (confirm('Permanently delete this emergency evidence clip?')) {
        await window.videoEvidenceService.deleteRecording(recId);
        if (activePlayingRecord && activePlayingRecord.id === recId) {
          closeActivePlayer();
        }
        renderRecordingsList();
      }
    }
  });

  function closeActivePlayer() {
    if (elRecordingsPlaybackVideo) {
      elRecordingsPlaybackVideo.pause();
      if (elRecordingsPlaybackVideo.src) {
        URL.revokeObjectURL(elRecordingsPlaybackVideo.src);
        elRecordingsPlaybackVideo.removeAttribute('src');
      }
    }
    if (elActiveVideoPlayerContainer) {
      elActiveVideoPlayerContainer.style.display = 'none';
    }
    activePlayingRecord = null;
  }

  elBtnCloseActiveVideo?.addEventListener('click', closeActivePlayer);

  elBtnDownloadActiveVideo?.addEventListener('click', () => {
    if (activePlayingRecord) {
      window.videoEvidenceService.downloadRecording(activePlayingRecord);
    }
  });

  elBtnClearAllRecordings?.addEventListener('click', async () => {
    if (confirm('Permanently delete ALL local emergency video & audio recordings? This cannot be undone.')) {
      closeActivePlayer();
      await window.videoEvidenceService.clearAllRecordings();
      renderRecordingsList();
      if (window.emergencyTools) {
        window.emergencyTools.showToast('All evidence recordings cleared.', 'info');
      }
    }
  });

  // Manual Stop button on floating video viewfinder
  elBtnStopVideoRecording?.addEventListener('click', async () => {
    if (window.videoEvidenceService && window.videoEvidenceService.isRecording) {
      const rec = await window.videoEvidenceService.stopRecording();
      if (elLiveVideoOverlay) elLiveVideoOverlay.style.display = 'none';
      if (window.emergencyTools) {
        window.emergencyTools.showToast('Evidence recording saved in vault.', 'success', 3500);
      }
    }
  });

  // Listen to video evidence events
  window.addEventListener('sos:video_started', () => {
    if (elLiveVideoOverlay) elLiveVideoOverlay.style.display = 'block';
  });

  window.addEventListener('sos:video_tick', (e) => {
    if (elLiveVideoTimer && e.detail && e.detail.formatted) {
      elLiveVideoTimer.textContent = e.detail.formatted;
    }
  });

  window.addEventListener('sos:video_stopped', () => {
    if (elLiveVideoOverlay) elLiveVideoOverlay.style.display = 'none';
    if (elCountdownVideoNotice) elCountdownVideoNotice.style.display = 'none';
    renderRecordingsList();
  });

  window.addEventListener('sos:video_error', (e) => {
    if (elLiveVideoOverlay) elLiveVideoOverlay.style.display = 'none';
    if (elCountdownVideoNotice) elCountdownVideoNotice.style.display = 'none';
    const err = (e.detail && e.detail.message) || 'Video recording error';
    if (window.emergencyTools) {
      window.emergencyTools.showToast(err, 'warning', 5000);
    }
  });

  // -------------------------------------------------------------
  // Quick Emergency Toolkit & Device Tools Controllers
  // -------------------------------------------------------------
  const elBtnToolStrobe = document.getElementById('btnToolStrobe');
  const elBtnToolWhistle = document.getElementById('btnToolWhistle');
  const elBtnToolShare = document.getElementById('btnToolShare');
  const elBtnToolDirect = document.getElementById('btnToolDirect');
  
  const elStrobeModal = document.getElementById('strobeModal');
  const elWhistleModal = document.getElementById('whistleModal');
  const elDirectSosModal = document.getElementById('directSosModal');
  const elScreenStrobeOverlay = document.getElementById('screenStrobeOverlay');

  const elBtnToggleHardwareTorch = document.getElementById('btnToggleHardwareTorch');
  const elTxtTorchBtn = document.getElementById('txtTorchBtn');
  const elBtnLaunchScreenStrobe = document.getElementById('btnLaunchScreenStrobe');
  const elToolStrobeStatus = document.getElementById('toolStrobeStatus');

  const elBtnWhistleToggleBig = document.getElementById('btnWhistleToggleBig');
  const elTxtWhistleBig = document.getElementById('txtWhistleBig');
  const elToolWhistleStatus = document.getElementById('toolWhistleStatus');

  let activeStrobeMode = 'fast';
  let activeStrobeColor = '#FFFFFF';
  let activeWhistleMode = 'continuous';

  // Open Tool Modals from Toolkit Grid
  elBtnToolStrobe?.addEventListener('click', () => {
    elStrobeModal?.classList.add('active');
  });

  elBtnToolWhistle?.addEventListener('click', () => {
    elWhistleModal?.classList.add('active');
  });

  elBtnToolShare?.addEventListener('click', () => {
    if (window.emergencyTools) {
      window.emergencyTools.shareQuickLocation();
    }
  });

  elBtnToolDirect?.addEventListener('click', () => {
    elDirectSosModal?.classList.add('active');
  });

  // Strobe: Hardware Torch Toggle
  elBtnToggleHardwareTorch?.addEventListener('click', async () => {
    if (!window.emergencyTools) return;
    const isTorchOn = await window.emergencyTools.toggleTorch();
    if (elTxtTorchBtn) {
      elTxtTorchBtn.textContent = isTorchOn ? 'Turn OFF Camera Torch' : 'Turn On Camera Torch';
    }
    if (elToolStrobeStatus) {
      elToolStrobeStatus.textContent = isTorchOn ? 'TORCH ACTIVE ⚡' : 'Torch & SOS Beacon';
    }
    elBtnToolStrobe?.classList.toggle('active', isTorchOn);
  });

  // Strobe Mode Selection
  document.querySelectorAll('[data-strobe-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-strobe-mode]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeStrobeMode = btn.getAttribute('data-strobe-mode');
    });
  });

  // Strobe Color Selection
  document.querySelectorAll('[data-color]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-color]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeStrobeColor = btn.getAttribute('data-color');
    });
  });

  // Launch Fullscreen Strobe
  elBtnLaunchScreenStrobe?.addEventListener('click', () => {
    if (window.emergencyTools) {
      window.emergencyTools.startScreenStrobe(activeStrobeMode, activeStrobeColor);
      elStrobeModal?.classList.remove('active');
    }
  });

  // Dismiss Fullscreen Strobe on Tap or ESC
  elScreenStrobeOverlay?.addEventListener('click', () => {
    window.emergencyTools?.stopScreenStrobe();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (window.emergencyTools?.isStrobeActive) {
        window.emergencyTools.stopScreenStrobe();
      }
      if (window.emergencyTools?.isWhistlePlaying) {
        window.emergencyTools.stopWhistle();
      }
    }
  });

  // Whistle: Mode Selection
  document.querySelectorAll('[data-whistle-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-whistle-mode]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeWhistleMode = btn.getAttribute('data-whistle-mode');
      if (window.emergencyTools?.isWhistlePlaying) {
        window.emergencyTools.startWhistle(activeWhistleMode);
      }
    });
  });

  // Whistle: Big Button Toggle
  elBtnWhistleToggleBig?.addEventListener('click', () => {
    if (window.emergencyTools) {
      window.emergencyTools.toggleWhistle(activeWhistleMode);
    }
  });

  // Listen for Whistle State Changes
  window.addEventListener('sos:whistle_change', (e) => {
    const isPlaying = e.detail?.playing;
    if (elBtnWhistleToggleBig) {
      elBtnWhistleToggleBig.classList.toggle('playing', isPlaying);
    }
    if (elTxtWhistleBig) {
      elTxtWhistleBig.textContent = isPlaying ? 'STOP WHISTLE' : 'START WHISTLE';
    }
    if (elToolWhistleStatus) {
      elToolWhistleStatus.textContent = isPlaying ? 'BLASTING ACTIVE ⚠️' : 'Piercing Alarm';
    }
    elBtnToolWhistle?.classList.toggle('active', isPlaying);
  });

  // Direct Instant Emergency Dispatch
  document.querySelectorAll('.direct-sos-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-emergency');
      elDirectSosModal?.classList.remove('active');
      if (mode === 'crime') initiateEmergencyFlow(window.EMERGENCY_TYPES.CRIME);
      if (mode === 'medical') initiateEmergencyFlow(window.EMERGENCY_TYPES.MEDICAL);
      if (mode === 'fire') initiateEmergencyFlow(window.EMERGENCY_TYPES.FIRE);
    });
  });

  // Battery Update Event
  window.addEventListener('sos:battery_update', () => {
    refreshStatusDisplay();
  });

  // Initialize
  for (const country of window.SOS_COUNTRY_CODES || []) {
    const option = document.createElement('option');
    option.value = country.iso;
    option.dataset.dialCode = country.dialCode;
    option.textContent = `${country.name} (${country.dialCode})`;
    elContactCountryCode.appendChild(option);
  }
  refreshStatusDisplay();
  updateLocationStatus();
  if (window.storageService.getSettings().locationTrackingEnabled) {
    startLocationTracking();
  }
});
