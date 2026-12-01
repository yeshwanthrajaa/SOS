/**
 * SOS Guardian - Emergency Tools & Device Health Service
 * Provides:
 * 1. Battery & Power Monitoring (Battery Status API)
 * 2. High-Decibel Web Audio Safety Whistle & Morse Code SOS
 * 3. Screen Strobe & Hardware Flashlight Torch Controller
 * 4. 1-Tap Quick Emergency Location Sharing
 * 5. Screen Wake Lock to prevent screen sleep during emergencies
 * 6. Lightweight Toast Feedback System
 */

class EmergencyToolsService {
  constructor() {
    this.battery = null;
    this.batterySupported = false;
    this.audioCtx = null;
    this.whistleInterval = null;
    this.isWhistlePlaying = false;
    this.whistleMode = 'continuous'; // 'continuous', 'sos', 'pulse'
    
    // Strobe state
    this.isStrobeActive = false;
    this.strobeInterval = null;
    this.strobeMode = 'fast'; // 'fast', 'sos', 'beacon'
    this.strobeColor = '#FFFFFF';
    
    // Hardware torch
    this.torchActive = false;
    this.mediaStream = null;
    this.videoTrack = null;

    // Wake lock
    this.wakeLock = null;

    this._initBattery();
    this._initNetworkMonitor();
  }

  // --------------------------------------------------------------------------
  // 1. Toast Feedback Manager
  // --------------------------------------------------------------------------
  showToast(message, type = 'info', duration = 3000) {
    let container = document.getElementById('sosToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'sosToastContainer';
      container.className = 'sos-toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `sos-toast sos-toast-${type}`;
    
    const icon = type === 'success' ? '✓' : type === 'warning' ? '⚠️' : type === 'error' ? '✕' : 'ℹ️';
    toast.innerHTML = `<span class="toast-icon">${icon}</span><span class="toast-text">${message}</span>`;
    
    container.appendChild(toast);
    
    // Trigger animation
    requestAnimationFrame(() => toast.classList.add('visible'));

    setTimeout(() => {
      toast.classList.remove('visible');
      setTimeout(() => toast.remove(), 350);
    }, duration);
  }

  // --------------------------------------------------------------------------
  // 2. Battery & Power Monitoring
  // --------------------------------------------------------------------------
  async _initBattery() {
    if ('getBattery' in navigator) {
      try {
        this.battery = await navigator.getBattery();
        this.batterySupported = true;

        const updateBattery = () => {
          window.dispatchEvent(new CustomEvent('sos:battery_update', {
            detail: this.getBatteryInfo()
          }));
        };

        this.battery.addEventListener('levelchange', updateBattery);
        this.battery.addEventListener('chargingchange', updateBattery);
        updateBattery();
      } catch (e) {
        console.warn('Battery Status API not accessible:', e);
        this.batterySupported = false;
      }
    } else {
      this.batterySupported = false;
    }
  }

  getBatteryInfo() {
    if (!this.batterySupported || !this.battery) {
      return {
        supported: false,
        level: null,
        percentage: null,
        charging: false,
        text: 'N/A'
      };
    }

    const pct = Math.round(this.battery.level * 100);
    const charging = this.battery.charging;
    const isLow = pct <= 20;

    return {
      supported: true,
      level: this.battery.level,
      percentage: pct,
      charging: charging,
      isLow: isLow,
      text: `${pct}%${charging ? ' ⚡' : ''}`,
      detailedText: `Battery: ${pct}% (${charging ? 'Charging' : isLow ? 'LOW POWER' : 'Discharging'})`
    };
  }

  // --------------------------------------------------------------------------
  // 3. Network Monitoring
  // --------------------------------------------------------------------------
  _initNetworkMonitor() {
    window.addEventListener('online', () => {
      this.showToast('Device is back online', 'success');
      window.dispatchEvent(new CustomEvent('sos:network_update', { detail: { online: true } }));
    });

    window.addEventListener('offline', () => {
      this.showToast('No internet connection. SMS & Call intents still available.', 'warning', 4500);
      window.dispatchEvent(new CustomEvent('sos:network_update', { detail: { online: false } }));
    });
  }

  isOnline() {
    return navigator.onLine !== false;
  }

  // --------------------------------------------------------------------------
  // 4. Screen Wake Lock (Keep device alive during emergency)
  // --------------------------------------------------------------------------
  async requestWakeLock() {
    if ('wakeLock' in navigator && !this.wakeLock) {
      try {
        this.wakeLock = await navigator.wakeLock.request('screen');
        this.wakeLock.addEventListener('release', () => {
          this.wakeLock = null;
        });
      } catch (err) {
        console.warn('Wake Lock request failed:', err);
      }
    }
  }

  releaseWakeLock() {
    if (this.wakeLock) {
      this.wakeLock.release().catch(() => {});
      this.wakeLock = null;
    }
  }

  // --------------------------------------------------------------------------
  // 5. High-Decibel Safety Whistle Synthesizer (Web Audio API)
  // --------------------------------------------------------------------------
  _getAudioContext() {
    if (!this.audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.audioCtx = new AudioContext();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  /**
   * Generates a piercing dual-chamber pealess safety whistle sound (Fox 40 style).
   * 2800Hz + 2920Hz dual frequencies create natural acoustic beating/shrillness.
   */
  _playWhistleTone(duration = 0.5, volume = 0.35) {
    const ctx = this._getAudioContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gainNode = ctx.createGain();

    // Dual frequencies for acoustic shrillness / pealess whistle effect
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(2800, t);
    osc1.frequency.linearRampToValueAtTime(2850, t + duration * 0.1);
    osc1.frequency.linearRampToValueAtTime(2800, t + duration);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(2920, t);
    osc2.frequency.linearRampToValueAtTime(2980, t + duration * 0.1);
    osc2.frequency.linearRampToValueAtTime(2920, t + duration);

    // Smooth envelope to prevent audio click
    gainNode.gain.setValueAtTime(0.001, t);
    gainNode.gain.linearRampToValueAtTime(volume, t + 0.03);
    gainNode.gain.setValueAtTime(volume, t + duration - 0.04);
    gainNode.gain.linearRampToValueAtTime(0.001, t + duration);

    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + duration);
    osc2.stop(t + duration);
  }

  startWhistle(mode = 'continuous') {
    this.stopWhistle();
    this.whistleMode = mode;
    this.isWhistlePlaying = true;
    this.requestWakeLock();

    const ctx = this._getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume();
    }

    if (mode === 'continuous') {
      // Periodic powerful whistle blasts (0.75s blast, 0.25s breath)
      this._playWhistleTone(0.75, 0.4);
      this.whistleInterval = setInterval(() => {
        this._playWhistleTone(0.75, 0.4);
      }, 1000);
    } else if (mode === 'pulse') {
      // Rapid loud chirps
      this._playWhistleTone(0.2, 0.4);
      this.whistleInterval = setInterval(() => {
        this._playWhistleTone(0.2, 0.4);
      }, 350);
    } else if (mode === 'sos') {
      // Morse Code SOS: ... (short) --- (long) ... (short)
      // Dot = 150ms, Dash = 450ms, Gap = 150ms, Word gap = 800ms
      const pattern = [
        150, 150, 150, 150, 150, // S (... )
        300,                     // letter space
        450, 150, 450, 150, 450, // O (---)
        300,                     // letter space
        150, 150, 150, 150, 150, // S (...)
        1200                     // word space
      ];
      
      let step = 0;
      const runMorse = () => {
        if (!this.isWhistlePlaying) return;
        const dur = pattern[step];
        const isBeep = step % 2 === 0;
        if (isBeep) {
          this._playWhistleTone(dur / 1000, 0.4);
        }
        step = (step + 1) % pattern.length;
        this.whistleInterval = setTimeout(runMorse, dur);
      };
      runMorse();
    }

    window.dispatchEvent(new CustomEvent('sos:whistle_change', {
      detail: { playing: true, mode: this.whistleMode }
    }));
  }

  stopWhistle() {
    if (this.whistleInterval) {
      clearInterval(this.whistleInterval);
      clearTimeout(this.whistleInterval);
      this.whistleInterval = null;
    }
    this.isWhistlePlaying = false;
    this.releaseWakeLock();

    window.dispatchEvent(new CustomEvent('sos:whistle_change', {
      detail: { playing: false, mode: this.whistleMode }
    }));
  }

  toggleWhistle(mode = 'continuous') {
    if (this.isWhistlePlaying) {
      this.stopWhistle();
    } else {
      this.startWhistle(mode);
    }
    return this.isWhistlePlaying;
  }

  // --------------------------------------------------------------------------
  // 6. Flashlight Torch (Hardware LED on mobile)
  // --------------------------------------------------------------------------
  async toggleTorch() {
    if (this.torchActive) {
      await this.turnOffTorch();
      return false;
    } else {
      return await this.turnOnTorch();
    }
  }

  async turnOnTorch() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.showToast('Hardware torch is not supported on this device/browser. Use Screen Strobe.', 'warning');
      return false;
    }

    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });

      const track = this.mediaStream.getVideoTracks()[0];
      const capabilities = track.getCapabilities ? track.getCapabilities() : {};

      if (!capabilities.torch && !('torch' in capabilities)) {
        // Torch constraint not directly available in capabilities, but try applying
        try {
          await track.applyConstraints({ advanced: [{ torch: true }] });
          this.videoTrack = track;
          this.torchActive = true;
          this.showToast('Flashlight Torch ON', 'success');
          return true;
        } catch (e) {
          this.showToast('Hardware torch not available on this camera. Opening Screen Strobe.', 'warning');
          this.turnOffTorch();
          return false;
        }
      }

      await track.applyConstraints({ advanced: [{ torch: true }] });
      this.videoTrack = track;
      this.torchActive = true;
      this.showToast('Flashlight Torch ON', 'success');
      return true;
    } catch (err) {
      console.warn('Torch error:', err);
      this.showToast('Camera permission needed for torch. Use Screen Strobe.', 'warning');
      this.turnOffTorch();
      return false;
    }
  }

  async turnOffTorch() {
    if (this.videoTrack) {
      try {
        await this.videoTrack.applyConstraints({ advanced: [{ torch: false }] });
      } catch (e) {}
      this.videoTrack.stop();
      this.videoTrack = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
      this.mediaStream = null;
    }
    this.torchActive = false;
    this.showToast('Flashlight Torch OFF', 'info');
  }

  // --------------------------------------------------------------------------
  // 7. Fullscreen Visual Screen Strobe & Beacon
  // --------------------------------------------------------------------------
  startScreenStrobe(mode = 'fast', color = '#FFFFFF') {
    this.stopScreenStrobe();
    this.isStrobeActive = true;
    this.strobeMode = mode;
    this.strobeColor = color;
    this.requestWakeLock();

    const overlay = document.getElementById('screenStrobeOverlay');
    if (!overlay) return;

    overlay.classList.add('active');

    if (mode === 'beacon') {
      overlay.style.backgroundColor = color;
      overlay.style.opacity = '1';
      return;
    }

    if (mode === 'fast') {
      let state = false;
      this.strobeInterval = setInterval(() => {
        state = !state;
        overlay.style.backgroundColor = state ? color : '#000000';
      }, 70); // ~14Hz strobe for high visibility
    } else if (mode === 'sos') {
      // Visual Morse Code SOS
      const timings = [
        120, 120, 120, 120, 120, // S
        250,                     // letter gap
        380, 120, 380, 120, 380, // O
        250,                     // letter gap
        120, 120, 120, 120, 120, // S
        1000                     // repeat
      ];
      let idx = 0;
      const flash = () => {
        if (!this.isStrobeActive) return;
        const dur = timings[idx];
        const isLit = idx % 2 === 0;
        overlay.style.backgroundColor = isLit ? color : '#000000';
        idx = (idx + 1) % timings.length;
        this.strobeInterval = setTimeout(flash, dur);
      };
      flash();
    }
  }

  stopScreenStrobe() {
    if (this.strobeInterval) {
      clearInterval(this.strobeInterval);
      clearTimeout(this.strobeInterval);
      this.strobeInterval = null;
    }
    this.isStrobeActive = false;
    this.releaseWakeLock();

    const overlay = document.getElementById('screenStrobeOverlay');
    if (overlay) {
      overlay.classList.remove('active');
      overlay.style.backgroundColor = '';
    }
  }

  // --------------------------------------------------------------------------
  // 8. Quick Emergency Location Sharing
  // --------------------------------------------------------------------------
  async shareQuickLocation() {
    this.showToast('Fetching GPS coordinates...', 'info');

    let location = window.locationService.lastKnownLocation;
    if (!location || !location.available) {
      location = await window.locationService.getCurrentLocation(4000);
    }

    const batteryInfo = this.getBatteryInfo();
    const batteryLine = batteryInfo.supported ? `\nBattery: ${batteryInfo.percentage}%` : '';

    let shareTitle = 'EMERGENCY: My Current Location';
    let shareText = '';
    let shareUrl = '';

    if (location && location.available) {
      shareUrl = location.mapUrl;
      shareText = `EMERGENCY ALERT: I need assistance. My current coordinates are:\nLatitude: ${location.latitude}, Longitude: ${location.longitude}\nMap: ${location.mapUrl} (Accuracy: ±${location.accuracy}m)${batteryLine}`;
    } else {
      shareUrl = window.location.href;
      shareText = `EMERGENCY ALERT: I need immediate assistance! (GPS could not be acquired directly)${batteryLine}`;
    }

    // Try Web Share API (native on mobile devices)
    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl
        });
        this.showToast('Location shared successfully!', 'success');
        return;
      } catch (err) {
        if (err.name === 'AbortError') {
          return; // User dismissed share dialog
        }
        console.warn('Share API failed, falling back to clipboard:', err);
      }
    }

    // Fallback: Copy to clipboard
    try {
      await navigator.clipboard.writeText(shareText);
      this.showToast('Location coordinates copied to clipboard!', 'success', 4000);
    } catch (clipErr) {
      // Fallback prompt
      window.prompt('Copy your emergency location below:', shareText);
    }
  }

  // --------------------------------------------------------------------------
  // 9. Haptic Vibration Helper
  // --------------------------------------------------------------------------
  vibrate(pattern = [60, 40, 60]) {
    if ('vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch (e) {}
    }
  }
}

// Attach globally
window.emergencyTools = new EmergencyToolsService();
