/**
 * SOS Guardian - Video & Audio Evidence Recorder Service
 * Automatically captures both video and audio streams when an SOS alarm starts.
 * Features:
 * - MediaRecorder capture using best supported mimeType (webm / mp4).
 * - Persistent storage in browser IndexedDB (sos_guardian_db / recordings).
 * - Live floating camera preview viewfinder during recording.
 * - Recording duration timer, stop/save controls, and auto-stop safeguards.
 * - Download, playback, and incident audit trail association.
 */

const VIDEO_DB_NAME = 'sos_guardian_db';
const VIDEO_DB_VERSION = 1;
const VIDEO_STORE_NAME = 'video_recordings';

class VideoEvidenceService {
  constructor() {
    this.mediaRecorder = null;
    this.mediaStream = null;
    this.recordedChunks = [];
    this.isRecording = false;
    this.recordingStartTime = null;
    this.recordingTimer = null;
    this.currentIncidentId = null;
    this.currentEmergencyType = null;
    this.db = null;
    this._dbPromise = this._initDB();

    // Auto-stop timeout safeguard (default 5 minutes to prevent storage exhaustion)
    this.maxDurationMs = 5 * 60 * 1000;
    this._autoStopTimeout = null;
  }

  // --------------------------------------------------------------------------
  // IndexedDB Storage
  // --------------------------------------------------------------------------
  async _initDB() {
    if (!('indexedDB' in window)) {
      console.warn('IndexedDB is not supported on this browser.');
      return null;
    }

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(VIDEO_DB_NAME, VIDEO_DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(VIDEO_STORE_NAME)) {
          const store = db.createObjectStore(VIDEO_STORE_NAME, { keyPath: 'id' });
          store.createIndex('timestamp', 'timestamp', { unique: false });
          store.createIndex('incidentId', 'incidentId', { unique: false });
        }
      };

      request.onsuccess = (event) => {
        this.db = event.target.result;
        resolve(this.db);
      };

      request.onerror = (event) => {
        console.error('Failed to open IndexedDB for video recordings:', event.target.error);
        resolve(null);
      };
    });
  }

  async _getDB() {
    if (this.db) return this.db;
    return await this._dbPromise;
  }

  async saveRecording(recordingRecord) {
    const db = await this._getDB();
    if (!db) {
      console.warn('IndexedDB not available, skipping persistent storage.');
      return null;
    }

    return new Promise((resolve, reject) => {
      const tx = db.transaction([VIDEO_STORE_NAME], 'readwrite');
      const store = tx.objectStore(VIDEO_STORE_NAME);
      const req = store.put(recordingRecord);

      req.onsuccess = () => resolve(recordingRecord);
      req.onerror = () => {
        console.error('Failed to store video recording in IndexedDB:', req.error);
        reject(req.error);
      };
    });
  }

  async getAllRecordings() {
    const db = await this._getDB();
    if (!db) return [];

    return new Promise((resolve) => {
      const tx = db.transaction([VIDEO_STORE_NAME], 'readonly');
      const store = tx.objectStore(VIDEO_STORE_NAME);
      const req = store.getAll();

      req.onsuccess = () => {
        const items = (req.result || []).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        resolve(items);
      };
      req.onerror = () => resolve([]);
    });
  }

  async getRecordingById(id) {
    const db = await this._getDB();
    if (!db) return null;

    return new Promise((resolve) => {
      const tx = db.transaction([VIDEO_STORE_NAME], 'readonly');
      const store = tx.objectStore(VIDEO_STORE_NAME);
      const req = store.get(id);

      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  }

  async deleteRecording(id) {
    const db = await this._getDB();
    if (!db) return false;

    return new Promise((resolve) => {
      const tx = db.transaction([VIDEO_STORE_NAME], 'readwrite');
      const store = tx.objectStore(VIDEO_STORE_NAME);
      const req = store.delete(id);

      req.onsuccess = () => {
        window.dispatchEvent(new CustomEvent('sos:recordings_updated'));
        resolve(true);
      };
      req.onerror = () => resolve(false);
    });
  }

  async clearAllRecordings() {
    const db = await this._getDB();
    if (!db) return false;

    return new Promise((resolve) => {
      const tx = db.transaction([VIDEO_STORE_NAME], 'readwrite');
      const store = tx.objectStore(VIDEO_STORE_NAME);
      const req = store.clear();

      req.onsuccess = () => {
        window.dispatchEvent(new CustomEvent('sos:recordings_updated'));
        resolve(true);
      };
      req.onerror = () => resolve(false);
    });
  }

  // --------------------------------------------------------------------------
  // Camera & Audio Capabilities Check
  // --------------------------------------------------------------------------
  isSupported() {
    return !!(
      navigator.mediaDevices &&
      navigator.mediaDevices.getUserMedia &&
      window.MediaRecorder
    );
  }

  _getSupportedMimeType() {
    const types = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=h264,opus',
      'video/webm',
      'video/mp4;codecs=h264,aac',
      'video/mp4',
    ];

    for (const t of types) {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported(t)) {
        return t;
      }
    }
    return '';
  }

  // --------------------------------------------------------------------------
  // Recording Lifecycle: Start / Stop
  // --------------------------------------------------------------------------
  /**
   * Starts capturing both video and audio.
   * Called automatically when the emergency alarm starts (during countdown or immediate dispatch).
   */
  async startRecording(emergencyType = null, incidentId = null) {
    if (this.isRecording) {
      console.log('Video recording already in progress.');
      return { success: true, active: true };
    }

    if (!this.isSupported()) {
      const msg = 'Camera or microphone recording is not supported in this browser.';
      console.warn(msg);
      window.dispatchEvent(new CustomEvent('sos:video_error', { detail: { message: msg } }));
      return { success: false, error: msg };
    }

    this.currentEmergencyType = emergencyType;
    this.currentIncidentId = incidentId;
    this.recordedChunks = [];

    // Constraints: environment (back) camera preferred for evidence, with fallback to user (front)
    const constraints = {
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    };

    try {
      try {
        this.mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (streamErr) {
        // Fallback: try relaxed constraints (any camera + audio)
        console.warn('Initial camera/mic request failed, falling back to basic constraints:', streamErr);
        this.mediaStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
      }

      const mimeType = this._getSupportedMimeType();
      const options = mimeType ? { mimeType } : undefined;
      this.mediaRecorder = new MediaRecorder(this.mediaStream, options);

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          this.recordedChunks.push(event.data);
        }
      };

      this.mediaRecorder.onstop = async () => {
        await this._handleRecordingStopped();
      };

      this.mediaRecorder.onerror = (e) => {
        console.error('MediaRecorder error:', e);
      };

      // Request data in chunks every 1000ms for robustness
      this.mediaRecorder.start(1000);
      this.isRecording = true;
      this.recordingStartTime = Date.now();

      // UI Viewfinder binding
      this._attachStreamToLivePreview();

      // Dispatch event for UI
      window.dispatchEvent(
        new CustomEvent('sos:video_started', {
          detail: {
            emergencyType: this.currentEmergencyType,
            incidentId: this.currentIncidentId,
            mimeType: this.mediaRecorder.mimeType,
          },
        })
      );

      // Start elapsed timer
      this._startTimer();

      // Set safety timeout to auto-stop after max duration
      if (this._autoStopTimeout) clearTimeout(this._autoStopTimeout);
      this._autoStopTimeout = setTimeout(() => {
        if (this.isRecording) {
          console.log('Video recording reached maximum safe duration limit, stopping.');
          this.stopRecording();
        }
      }, this.maxDurationMs);

      return { success: true };
    } catch (err) {
      console.warn('Could not start video & audio recording:', err);
      let errorDesc = 'Camera / Microphone permission denied or device busy.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        errorDesc = 'Camera and microphone access was denied. Enable permissions in your browser to record emergency evidence.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        errorDesc = 'No camera or microphone found on this device.';
      }

      window.dispatchEvent(
        new CustomEvent('sos:video_error', {
          detail: { message: errorDesc, originalError: err },
        })
      );
      return { success: false, error: errorDesc };
    }
  }

  /**
   * Stops recording and finalizes the video evidence.
   */
  async stopRecording() {
    if (!this.isRecording || !this.mediaRecorder) {
      return null;
    }

    if (this._autoStopTimeout) {
      clearTimeout(this._autoStopTimeout);
      this._autoStopTimeout = null;
    }

    if (this.recordingTimer) {
      clearInterval(this.recordingTimer);
      this.recordingTimer = null;
    }

    return new Promise((resolve) => {
      this._onStopResolve = resolve;
      try {
        if (this.mediaRecorder.state !== 'inactive') {
          this.mediaRecorder.stop();
        } else {
          this._handleRecordingStopped().then(resolve);
        }
      } catch (e) {
        console.warn('Error while stopping MediaRecorder:', e);
        this._handleRecordingStopped().then(resolve);
      }
    });
  }

  async _handleRecordingStopped() {
    this.isRecording = false;
    const durationSec = this.recordingStartTime
      ? Math.round((Date.now() - this.recordingStartTime) / 1000)
      : 0;

    // Stop all media tracks so camera light turns off
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch (e) {}
      });
      this.mediaStream = null;
    }

    this._detachStreamFromLivePreview();

    // Create Blob
    const mimeType = (this.mediaRecorder && this.mediaRecorder.mimeType) || 'video/webm';
    const blob = new Blob(this.recordedChunks, { type: mimeType });

    const recId = 'REC-' + Date.now().toString(36).toUpperCase();
    const extension = mimeType.includes('mp4') ? 'mp4' : 'webm';
    const fileName = `sos-evidence-${Date.now()}.${extension}`;

    const record = {
      id: recId,
      incidentId: this.currentIncidentId || null,
      emergencyType: this.currentEmergencyType ? this.currentEmergencyType.label : 'Emergency Alert',
      timestamp: new Date().toISOString(),
      displayTime: new Date().toLocaleTimeString(),
      durationSec,
      sizeBytes: blob.size,
      mimeType,
      fileName,
      blob,
    };

    try {
      await this.saveRecording(record);
    } catch (saveErr) {
      console.warn('Failed to save recording to IndexedDB:', saveErr);
    }

    window.dispatchEvent(
      new CustomEvent('sos:video_stopped', {
        detail: {
          record,
        },
      })
    );

    window.dispatchEvent(new CustomEvent('sos:recordings_updated'));

    if (this._onStopResolve) {
      this._onStopResolve(record);
      this._onStopResolve = null;
    }

    return record;
  }

  // --------------------------------------------------------------------------
  // Timer & UI helpers
  // --------------------------------------------------------------------------
  _startTimer() {
    if (this.recordingTimer) clearInterval(this.recordingTimer);
    this.recordingTimer = setInterval(() => {
      if (!this.isRecording || !this.recordingStartTime) return;
      const elapsed = Math.floor((Date.now() - this.recordingStartTime) / 1000);
      const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
      const secs = String(elapsed % 60).padStart(2, '0');
      const formatted = `${mins}:${secs}`;

      window.dispatchEvent(
        new CustomEvent('sos:video_tick', {
          detail: { elapsed, formatted },
        })
      );
    }, 500);
  }

  _attachStreamToLivePreview() {
    const videoEl = document.getElementById('emergencyLiveVideo');
    if (videoEl && this.mediaStream) {
      videoEl.srcObject = this.mediaStream;
      videoEl.play().catch(() => {});
    }
  }

  _detachStreamFromLivePreview() {
    const videoEl = document.getElementById('emergencyLiveVideo');
    if (videoEl) {
      videoEl.srcObject = null;
    }
  }

  // --------------------------------------------------------------------------
  // Utility: Download recording
  // --------------------------------------------------------------------------
  downloadRecording(record) {
    if (!record || !record.blob) return;
    const url = URL.createObjectURL(record.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = record.fileName || `sos-evidence-${record.id}.webm`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1000);
  }
}

// Global instance
window.videoEvidenceService = new VideoEvidenceService();
