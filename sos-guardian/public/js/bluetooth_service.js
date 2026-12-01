/**
 * SOS Guardian - Real-Time Nearby Bluetooth Devices & Gadgets Service
 * Discovers and connects real Bluetooth Low Energy (BLE) peripherals:
 * smartphones, tablets, laptops, smartwatches, panic buttons, and health fobs.
 * Uses the Web Bluetooth API with real-time GATT server connection and battery telemetry.
 */

class BluetoothService {
  constructor() {
    this.devices = new Map();
    this.isScanning = false;
    this.isPassiveScanning = false;
    this.leScan = null;
    this.passiveScanError = null;
    this.isSupported = 'bluetooth' in navigator;
    this.canPassiveScan = this.isSupported && typeof navigator.bluetooth?.requestLEScan === 'function';
    this.showDemoDevices = false;

    this._onAdvertisement = this._handleAdvertisement.bind(this);

    // Load previously permitted devices and stored pairings
    this._initPermittedDevices();
  }

  /**
   * Load real devices previously granted permission by the user via Web Bluetooth
   */
  async _initPermittedDevices() {
    if (this.isSupported && navigator.bluetooth && typeof navigator.bluetooth.getDevices === 'function') {
      try {
        const permitted = await navigator.bluetooth.getDevices();
        for (const device of permitted) {
          this._registerDeviceObject(device, false);
        }
      } catch (err) {
        console.warn('Could not retrieve previously permitted Bluetooth devices:', err);
      }
    }

    // Load any remembered device metadata from storage
    try {
      const saved = JSON.parse(localStorage.getItem('sos_saved_ble_devices') || '[]');
      saved.forEach((item) => {
        if (!this.devices.has(item.id)) {
          this.devices.set(item.id, {
            ...item,
            paired: true,
            status: 'disconnected',
            isReal: true,
            nativeDevice: null,
          });
        }
      });
    } catch (e) {}

    window.dispatchEvent(new CustomEvent('sos:devices_updated'));
  }

  _saveDeviceList() {
    try {
      const serializable = [];
      this.devices.forEach((dev) => {
        if (dev.isReal && dev.paired) {
          serializable.push({
            id: dev.id,
            name: dev.name,
            category: dev.category,
            categoryLabel: dev.categoryLabel,
            categoryIcon: dev.categoryIcon,
            batteryLevel: dev.batteryLevel,
            description: dev.description,
            lastSeen: dev.lastSeen,
          });
        }
      });
      localStorage.setItem('sos_saved_ble_devices', JSON.stringify(serializable));
    } catch (e) {}
  }

  /**
   * Classify device category based on name and advertised properties
   */
  _detectCategory(name = '') {
    const n = name.toLowerCase();

    // Smartphone / Mobile
    if (
      n.includes('phone') ||
      n.includes('iphone') ||
      n.includes('galaxy') ||
      n.includes('pixel') ||
      n.includes('oneplus') ||
      n.includes('xiaomi') ||
      n.includes('redmi') ||
      n.includes('oppo') ||
      n.includes('vivo') ||
      n.includes('realme') ||
      n.includes('motorola') ||
      n.includes('nokia') ||
      n.includes('huawei') ||
      n.includes('mobile') ||
      n.includes('android')
    ) {
      return { category: 'phone', label: 'Smartphone', icon: '📱' };
    }

    // Tablet / iPad
    if (n.includes('pad') || n.includes('ipad') || n.includes('tab') || n.includes('tablet')) {
      return { category: 'tablet', label: 'Tablet', icon: '📱' };
    }

    // Laptop / PC / Desktop
    if (
      n.includes('macbook') ||
      n.includes('laptop') ||
      n.includes('thinkpad') ||
      n.includes('dell') ||
      n.includes('hp') ||
      n.includes('lenovo') ||
      n.includes('surface') ||
      n.includes('desktop') ||
      n.includes('pc') ||
      n.includes('windows') ||
      n.includes('imac') ||
      n.includes('mac')
    ) {
      return { category: 'laptop', label: 'Laptop / PC', icon: '💻' };
    }

    // Smartwatch / Fitness Band
    if (
      n.includes('watch') ||
      n.includes('band') ||
      n.includes('fitbit') ||
      n.includes('garmin') ||
      n.includes('wear') ||
      n.includes('amazfit') ||
      n.includes('mi band')
    ) {
      return { category: 'watch', label: 'Smartwatch / Band', icon: '⌚' };
    }

    // Audio / Headphones
    if (
      n.includes('airpod') ||
      n.includes('bud') ||
      n.includes('headphone') ||
      n.includes('headset') ||
      n.includes('earphone') ||
      n.includes('speaker') ||
      n.includes('sound') ||
      n.includes('audio') ||
      n.includes('sony wh') ||
      n.includes('bose') ||
      n.includes('jbl')
    ) {
      return { category: 'audio', label: 'Audio Device', icon: '🎧' };
    }

    // Panic Button / Beacon / Health Fob
    if (n.includes('flic') || n.includes('button') || n.includes('beacon') || n.includes('sos') || n.includes('pendant')) {
      return { category: 'sos_gadget', label: 'SOS Panic Fob', icon: '🚨' };
    }

    return { category: 'gadget', label: 'Bluetooth Device', icon: '📡' };
  }

  /**
   * Register a real native BluetoothDevice object from Web Bluetooth API
   */
  _registerDeviceObject(device, isNewlyDiscovered = false) {
    const cat = this._detectCategory(device.name || '');

    const record = {
      id: device.id,
      name: device.name || `Bluetooth Device (${device.id.slice(-4)})`,
      category: cat.category,
      categoryLabel: cat.label,
      categoryIcon: cat.icon,
      status: device.gatt && device.gatt.connected ? 'connected' : 'disconnected',
      paired: true,
      batteryLevel: null,
      rssi: -65,
      description: `Real nearby ${cat.label} (Web Bluetooth)`,
      lastSeen: isNewlyDiscovered ? 'Just now' : 'Previously paired',
      isReal: true,
      compatible: true,
      nativeDevice: device,
    };

    // Attach real-time GATT disconnection handler
    device.addEventListener('gattserverdisconnected', () => {
      const current = this.devices.get(device.id);
      if (current) {
        current.status = 'disconnected';
        current.lastSeen = 'Disconnected just now';
        window.dispatchEvent(new CustomEvent('sos:devices_updated'));
      }
    });

    // Watch real-time advertisements for live RSSI updates if supported
    if (typeof device.watchAdvertisements === 'function') {
      device.watchAdvertisements().then(() => {
        device.addEventListener('advertisementreceived', (evt) => {
          const current = this.devices.get(device.id);
          if (current) {
            current.rssi = evt.rssi;
            current.lastSeen = 'Just now';
            window.dispatchEvent(new CustomEvent('sos:devices_updated'));
          }
        });
      }).catch(() => {});
    }

    this.devices.set(device.id, record);
    this._saveDeviceList();
    window.dispatchEvent(new CustomEvent('sos:devices_updated'));
    return record;
  }

  /**
   * Request and pair a real nearby Bluetooth device (Mobile, Tablet, Laptop, Watch, Fob)
   * Opens the browser's native Bluetooth discovery picker
   */
  async scanForRealDevice() {
    if (!this.isSupported) {
      throw new Error(
        'Web Bluetooth is not available in this browser. Please open this app in Google Chrome, Microsoft Edge, or a WebBluetooth-compatible mobile browser.'
      );
    }

    try {
      this.isScanning = true;
      window.dispatchEvent(new CustomEvent('sos:ble_scan_start'));

      // Comprehensive standard GATT services list
      // Allows pairing with phones, tablets, laptops, accessories, and panic gadgets
      const optionalServices = [
        'battery_service',          // 0x180F - Real device battery level
        'device_information',      // 0x180A - Real manufacturer/model
        'generic_access',          // 0x1800 - Device name and appearance
        'generic_attribute',       // 0x1801
        'immediate_alert',         // 0x1802 - Panic hardware
        'heart_rate',              // 0x180D - Fitness wearables
        'human_interface_device',  // 0x1812 - Keyboards/Clickers/Fobs
        'health_thermometer',      // 0x1809
      ];

      // Launch native browser Bluetooth picker dialog showing all real nearby devices
      const device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: optionalServices,
      });

      const record = this._registerDeviceObject(device, true);

      // Attempt immediate real GATT connection
      if (device.gatt) {
        try {
          const server = await device.gatt.connect();
          record.status = 'connected';
          record.lastSeen = 'Connected just now';

          // Try reading real battery level characteristic if device exposes it
          try {
            const bService = await server.getPrimaryService('battery_service');
            const bChar = await bService.getCharacteristic('battery_level');
            const val = await bChar.readValue();
            record.batteryLevel = val.getUint8(0);
          } catch (e) {
            // Not all phones/laptops expose battery via BLE GATT
          }

          // Try reading device information (manufacturer name / model)
          try {
            const infoService = await server.getPrimaryService('device_information');
            try {
              const mfgChar = await infoService.getCharacteristic('manufacturer_name_string');
              const mfgVal = await mfgChar.readValue();
              const mfgName = new TextDecoder().decode(mfgVal);
              record.description = `${mfgName} ${record.categoryLabel}`;
            } catch (e) {}
          } catch (e) {}

        } catch (connErr) {
          console.warn('Real GATT connect notice:', connErr);
          record.status = 'disconnected';
        }
      }

      this._saveDeviceList();
      window.dispatchEvent(new CustomEvent('sos:devices_updated'));
      return record;
    } catch (err) {
      if (err.name === 'NotFoundError') {
        // User closed or dismissed the native device picker
        return null;
      }
      throw err;
    } finally {
      this.isScanning = false;
      window.dispatchEvent(new CustomEvent('sos:ble_scan_end'));
    }
  }

  /**
   * Connect or disconnect a real device via GATT
   */
  async toggleConnection(deviceId) {
    const dev = this.devices.get(deviceId);
    if (!dev) return false;

    if (dev.status === 'connected') {
      if (dev.nativeDevice && dev.nativeDevice.gatt && dev.nativeDevice.gatt.connected) {
        dev.nativeDevice.gatt.disconnect();
      }
      dev.status = 'disconnected';
      dev.lastSeen = 'Disconnected';
    } else {
      if (dev.nativeDevice && dev.nativeDevice.gatt) {
        try {
          dev.status = 'connecting';
          window.dispatchEvent(new CustomEvent('sos:devices_updated'));
          const server = await dev.nativeDevice.gatt.connect();
          dev.status = 'connected';
          dev.lastSeen = 'Connected just now';

          // Refresh battery if available
          try {
            const bService = await server.getPrimaryService('battery_service');
            const bChar = await bService.getCharacteristic('battery_level');
            const val = await bChar.readValue();
            dev.batteryLevel = val.getUint8(0);
          } catch (e) {}
        } catch (e) {
          console.warn('GATT connection failed:', e);
          dev.status = 'disconnected';
          alert(`Could not connect to "${dev.name}". Ensure device Bluetooth is ON and within range.`);
        }
      } else {
        alert(`Device "${dev.name}" must be paired again using "Scan & Connect Real Bluetooth Device".`);
      }
    }

    this._saveDeviceList();
    window.dispatchEvent(new CustomEvent('sos:devices_updated'));
    return dev.status === 'connected';
  }

  /**
   * Forget / Unpair a device from the list
   */
  async forgetDevice(deviceId) {
    const dev = this.devices.get(deviceId);
    if (!dev) return;

    if (dev.nativeDevice && dev.nativeDevice.gatt && dev.nativeDevice.gatt.connected) {
      try {
        dev.nativeDevice.gatt.disconnect();
      } catch (e) {}
    }

    if (dev.nativeDevice && typeof dev.nativeDevice.forget === 'function') {
      try {
        await dev.nativeDevice.forget();
      } catch (e) {}
    }

    this.devices.delete(deviceId);
    this._saveDeviceList();
    window.dispatchEvent(new CustomEvent('sos:devices_updated'));
  }

  /**
   * Simulate a remote hardware trigger from a connected gadget
   */
  simulateHardwareTrigger(deviceId, tapCount = 1) {
    const dev = this.devices.get(deviceId);
    if (!dev) return;

    if (dev.status !== 'connected') {
      alert(`Cannot trigger emergency: "${dev.name}" is not currently connected.`);
      return;
    }

    console.log(`[BLE Hardware Trigger] Signal received from ${dev.name}: ${tapCount} clicks`);
    window.dispatchEvent(
      new CustomEvent('sos:hardware_trigger', {
        detail: {
          device: dev,
          tapCount: tapCount,
        },
      })
    );
  }

  /**
   * Optional demo gadgets toggle (for development / testing without physical hardware)
   */
  setDemoMode(enabled) {
    this.showDemoDevices = enabled;
    if (enabled) {
      this._initDemoGadgets();
    } else {
      // Remove demo gadgets
      const toRemove = [];
      this.devices.forEach((dev, key) => {
        if (!dev.isReal) toRemove.push(key);
      });
      toRemove.forEach((k) => this.devices.delete(k));
    }
    window.dispatchEvent(new CustomEvent('sos:devices_updated'));
  }

  _initDemoGadgets() {
    const demoDevices = [
      {
        id: 'demo-flic-sos',
        name: 'Guardian BLE Panic Button (Demo)',
        category: 'sos_gadget',
        categoryLabel: 'SOS Panic Fob',
        categoryIcon: '🚨',
        status: 'connected',
        paired: true,
        batteryLevel: 94,
        rssi: -58,
        description: 'Simulated wearable emergency fob (Demo Mode)',
        lastSeen: 'Just now',
        isReal: false,
        compatible: true,
      },
      {
        id: 'demo-watch-pro',
        name: 'SmartWatch SOS Companion (Demo)',
        category: 'watch',
        categoryLabel: 'Smartwatch',
        categoryIcon: '⌚',
        status: 'unpaired',
        paired: false,
        batteryLevel: 78,
        rssi: -72,
        description: 'Simulated nearby WearOS smartwatch (Demo Mode)',
        lastSeen: '2 mins ago',
        isReal: false,
        compatible: true,
      },
      {
        id: 'demo-laptop-nearby',
        name: 'Nearby Laptop (Demo)',
        category: 'laptop',
        categoryLabel: 'Laptop / PC',
        categoryIcon: '💻',
        status: 'unpaired',
        paired: false,
        batteryLevel: null,
        rssi: -68,
        description: 'Simulated nearby Bluetooth laptop (Demo Mode)',
        lastSeen: 'Just now',
        isReal: false,
        compatible: true,
      },
    ];

    demoDevices.forEach((dev) => {
      if (!this.devices.has(dev.id)) {
        this.devices.set(dev.id, dev);
      }
    });
  }

  /**
   * Handle real-time BLE advertisement packet from nearby unpaired or paired devices
   */
  _handleAdvertisement(event) {
    const dev = event.device;
    if (!dev) return;

    const existing = this.devices.get(dev.id);
    if (existing) {
      existing.rssi = event.rssi ?? existing.rssi;
      existing.lastSeen = 'Just now';
      if (!existing.name && event.name) {
        existing.name = event.name;
      }
    } else {
      const name = event.name || dev.name || `Nearby BLE (${dev.id.slice(-4)})`;
      const cat = this._detectCategory(name);
      this.devices.set(dev.id, {
        id: dev.id,
        name,
        category: cat.category,
        categoryLabel: cat.label,
        categoryIcon: cat.icon,
        status: 'unpaired',
        paired: false,
        batteryLevel: null,
        rssi: event.rssi ?? -75,
        description: `Nearby unpaired ${cat.label} (Live BLE Broadcast)`,
        lastSeen: 'Just now',
        isReal: true,
        compatible: true,
        nativeDevice: dev,
      });
    }

    window.dispatchEvent(new CustomEvent('sos:devices_updated'));
  }

  /**
   * Start passive real-time BLE advertisement scanning for nearby unpaired devices
   * (Requires browser support for navigator.bluetooth.requestLEScan)
   */
  async startPassiveScan() {
    if (!this.canPassiveScan) {
      this.passiveScanError = 'Passive background scanning requires Chrome/Edge with Experimental Web Platform Features enabled. Use "Scan & Connect Real Bluetooth Device" to view all nearby unpaired devices in the browser picker.';
      return { started: false, reason: this.passiveScanError };
    }

    try {
      this.stopPassiveScan();
      navigator.bluetooth.addEventListener('advertisementreceived', this._onAdvertisement);
      this.leScan = await navigator.bluetooth.requestLEScan({
        acceptAllAdvertisements: true,
        keepRepeatedDevices: true,
      });
      this.isPassiveScanning = true;
      this.passiveScanError = null;
      window.dispatchEvent(new CustomEvent('sos:devices_updated'));
      return { started: true };
    } catch (err) {
      this.isPassiveScanning = false;
      this.passiveScanError = err.message || 'Passive BLE scan could not start.';
      window.dispatchEvent(new CustomEvent('sos:devices_updated'));
      return { started: false, reason: this.passiveScanError };
    }
  }

  stopPassiveScan() {
    if (this.leScan) {
      try {
        this.leScan.stop();
      } catch (e) {}
      this.leScan = null;
    }
    if (navigator.bluetooth) {
      navigator.bluetooth.removeEventListener('advertisementreceived', this._onAdvertisement);
    }
    this.isPassiveScanning = false;
  }

  /**
   * Pair and connect an unpaired device
   */
  async pairUnpairedDevice(deviceId) {
    const dev = this.devices.get(deviceId);
    if (!dev) return false;

    if (!dev.isReal) {
      dev.paired = true;
      dev.status = 'connected';
      dev.lastSeen = 'Connected just now';
      window.dispatchEvent(new CustomEvent('sos:devices_updated'));
      return true;
    }

    return await this.scanForRealDevice();
  }

  getDeviceList() {
    return Array.from(this.devices.values());
  }

  getPairedDevices() {
    return this.getDeviceList().filter((d) => d.paired);
  }

  getUnpairedDevices() {
    return this.getDeviceList().filter((d) => !d.paired);
  }

  getConnectedCount() {
    let count = 0;
    this.devices.forEach((d) => {
      if (d.status === 'connected') count++;
    });
    return count;
  }
}

window.bluetoothService = new BluetoothService();
