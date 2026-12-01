# SOS Guardian – Smart Emergency Alert System

[![Platform](https://img.shields.io/badge/Platforms-Android%20%7C%20iOS%20%7C%20Web%20PWA-red.svg)](https://github.com/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**SOS Guardian** is a modern, life-saving mobile emergency response application engineered for high-stress situations. It features a prominent, glowing circular SOS button at the center of the screen that accurately recognizes **single**, **double**, and **triple** taps to immediately identify the emergency type and trigger multi-channel dispatches (**SMS**, **WhatsApp**, and **Phone Call**) with precise GPS coordinates, while seamlessly discovering nearby **Bluetooth Low Energy (BLE)** wearable gadgets.

---

## 📋 System Architecture & Core Features

```mermaid
flowchart TD
    User([User in Distress]) -->|Taps Center SOS Button| TapDetector[Multi-Tap Sequence Engine]
    
    TapDetector -->|1x Tap: Crime / Personal Danger| CrimeFlow[Crime Emergency Pipeline]
    TapDetector -->|2x Taps: Medical Assistance| MedFlow[Medical Emergency Pipeline]
    TapDetector -->|3x Taps: Fire Rescue| FireFlow[Fire Emergency Pipeline]
    
    BLE[Nearby BLE Wearables / Fobs] -->|Remote Hardware Click| TapDetector

    CrimeFlow --> Countdown[Cancellation Countdown Window 4s]
    MedFlow --> Countdown
    FireFlow --> Countdown

    Countdown -->|User Cancels| Cancelled[Halt Alert & Log Incident]
    Countdown -->|Confirmed / Expired| GPS[GPS Location Fix w/ 5s Timeout]
    
    GPS --> Dispatch[Multi-Channel Dispatcher]
    Dispatch --> SMS["📱 Twilio SMS API"]
    Dispatch --> WA["💬 Twilio WhatsApp Business API"]
    Dispatch --> CALL["📞 Native Phone Dialer (tel:)"]
    
    Dispatch --> Tracker[Transparent Outcome Audit Modal]
```

---

## 🚨 Emergency Classification Matrix

| Tap Sequence | Emergency Category | Theme Color | Prepared Alert Message | Action Channels |
| :--- | :--- | :--- | :--- | :--- |
| **1x Tap** | **Crime & Safety** | 🔴 Bold Red | `"CRIME & SAFETY EMERGENCY! I am in immediate personal danger and need urgent intervention. My current location is: [GPS Link]"` | SMS + WhatsApp + Phone Call |
| **2x Taps** | **Medical Aid** | 🔵 Urgent Blue | `"MEDICAL EMERGENCY! I need urgent medical assistance. My current location is: [GPS Link]"` | SMS + WhatsApp + Phone Call |
| **3x Taps** | **Fire Rescue** | 🟠 Rescue Orange | `"FIRE EMERGENCY! Fire assistance is needed urgently. My current location is: [GPS Link]"` | SMS + WhatsApp + Phone Call |

---

## 📂 Project Directory Structure

```text
sos-guardian/
├── public/                       # Full Interactive Mobile Web Application & PWA
│   ├── css/
│   │   └── styles.css            # Dark slate emergency theme, pulse rings, responsive mobile shell
│   ├── js/
│   │   ├── app.js                # Master UI controller and state machine
│   │   ├── video_evidence_service.js # Automated video & audio recording, IndexedDB storage, and export
│   │   ├── emergency_tools.js    # Flashlight strobe, loud whistle, battery monitor & quick share
│   │   ├── tap_detector.js       # Multi-tap sequence recognition engine (850ms window)
│   │   ├── location_service.js   # GPS location fetch with 5-second strict timeout fallback
│   │   ├── alert_service.js      # SMS, WhatsApp, Phone dialer, & Web Audio emergency siren
│   │   ├── bluetooth_service.js  # Web Bluetooth API + Smartwatch/Panic Button peripheral manager
│   │   └── storage_service.js    # Secure persistence for contacts, preferences, and audit history
│   └── index.html                # High-contrast mobile interface with central circular SOS button
├── flutter_app/                  # Complete Native Flutter Mobile Codebase (Android & iOS)
│   ├── pubspec.yaml              # Dependencies: geolocator, flutter_blue_plus, url_launcher
│   ├── android/                  # AndroidManifest.xml with fine location, SMS, call & BLE permissions
│   ├── ios/                      # Info.plist with iOS usage descriptions and URL scheme queries
│   └── lib/
│       ├── main.dart             # App entry point
│       ├── models/               # Emergency type data structures
│       ├── services/             # Native tap engine, location, and alert dispatcher
│       └── screens/              # HomeScreen, SettingsScreen, and DevicesScreen
├── react_native_app/             # Complete React Native / Expo Codebase
│   ├── App.js                    # Mobile application root with multi-tap engine & modals
│   ├── package.json              # React Native, Expo Location, Haptics, Linking, BLE
│   ├── app.json                  # Native permissions configuration for Android & iOS
│   ├── components/SOSButton.js   # Pulsating circular red SOS button component
│   └── services/EmergencyEngine.js
├── serve.py                      # Local Python launcher for immediate testing
└── README.md                     # Comprehensive documentation
```

---

## ⚡ Quick Start: Run & Test Immediately

You can test the entire SOS Guardian mobile system immediately using the included local Python server:

```powershell
# From the project directory:
.\.venv\Scripts\python.exe sos-guardian\serve.py
```

1. The server starts at `http://localhost:8080` (and prints your local Wi-Fi IP so you can test directly on your physical smartphone).
2. **Central SOS Button:**
   - Single tap: Visual feedback marks `Tap 1/3: Crime Emergency`.
   - Double tap: Visual feedback marks `Tap 2/3: Medical Emergency`.
   - Triple tap: Visual feedback marks `Tap 3/3: Fire Emergency`.
3. **Cancellation Countdown & Evidence Capture:**
   - A 4-second audible siren countdown starts with a large **CANCEL / FALSE ALARM** button to prevent accidental alerts.
   - **Automatic Video & Audio Capture:** The instant the alarm triggers, device camera video and microphone audio begin recording automatically via MediaStream and MediaRecorder. A live floating viewfinder provides visual confirmation, and recorded evidence is preserved in device IndexedDB with playback and download options.
4. **Action Outcome Tracker:**
   - Transparently displays each stage of dispatch: GPS acquisition, Twilio SMS, automatic Twilio WhatsApp send, and Phone dialer.
5. **Emergency Toolkit & Health Diagnostics:**
   - **Flashlight & Screen Strobe Beacon:** High-frequency 14Hz visual strobe, SOS Morse Code (`... --- ...`), and constant lantern mode in White, Red, Blue, or Amber, plus hardware camera torch support.
   - **Loud Safety Whistle:** Authentic dual-chamber 2.8kHz acoustic synthesizer (Fox 40 pealess whistle emulation) with continuous blast, Morse SOS, and pulse alarm modes.
   - **Battery & Device Health Monitor:** Automatic device battery percentage and charging state detection, inclusion of battery telemetry in emergency dispatch payloads, and low-power alerts.
   - **1-Tap Quick GPS Share:** Instant native mobile location sharing or 1-touch copy to clipboard.
   - **Direct Instant SOS:** Instant single-touch buttons to immediately trigger Crime, Medical, or Fire pipelines without waiting for tap sequence timers.
   - **Tactile Haptic Feedback:** Vibrations on multi-tap touches.
6. **Real-Time Bluetooth Devices & Gadgets:**
   - **Real Nearby Device Discovery:** Scans for and pairs real nearby Bluetooth Low Energy devices—including **smartphones, tablets, laptops, smartwatches, and panic buttons** using the standard Web Bluetooth API (`acceptAllDevices: true`).
   - **Zero Fake Devices by Default:** Displays genuine discovered devices with their real names, device category (📱 Mobile, 💻 Laptop, ⌚ Wearable), live GATT connection state, real battery levels (via 0x180F), and signal RSSI dBm.
   - **Live GATT Controls:** Connect, disconnect, and unpair real hardware gadgets with live `gattserverdisconnected` event handling. Includes an optional toggle for offline simulation.
7. **Settings & Diagnostics:**
   - Add and remove multiple emergency contacts using the country-code dropdown and a separate national-number field. The first contact is the primary recipient; use **Set as first** to change priority. Relationship and number details are stored in this browser on this device. SMS and WhatsApp alerts are sent automatically through the configured Twilio backend when an SOS is dispatched. If the automatic WhatsApp request fails or Twilio immediately rejects it, the alert report provides a manual WhatsApp option.
   - Optionally enable location tracking while the app is open. The browser requests permission, keeps updates in memory on this device, and shares the latest fix in SOS messages and the local incident log. Use HTTPS (or localhost); browsers may suspend background tabs, and closed browsers stop tracking. This is not a continuous background safety service.
   - Test WhatsApp sends a real, clearly labeled test message to the primary contact without triggering an SOS. The hosted site requires Twilio configuration, the recipient allowlist, and the private dispatch token. Test SMS opens the messaging app, and Test Call opens the dialer.
   - Toggle **Test Mode** on or off.

### Publish the website on Netlify

The web PWA is a static site and can be deployed to Netlify:

1. Sign in to Netlify and choose **Add new site → Deploy manually**.
2. Upload the contents of the repository's `public` folder. Netlify will provide a public HTTPS URL.
3. For Git-connected deployments, the root `netlify.toml` already sets `public` as the publish directory.

The PWA and its offline assets will work on that URL. For automatic SMS and WhatsApp, claim the site, connect this project to a Git repository, and deploy from the repository so Netlify can build the functions in `netlify/functions`. A static Drop upload does not install these server functions.

Configure these environment variables in the Netlify site settings (never in frontend files):

- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_PHONE_NUMBER`
- `TWILIO_WHATSAPP_NUMBER` in the form `whatsapp:+<number>` if WhatsApp sending is enabled
- `SOS_ALLOWED_ORIGIN` as the exact deployed HTTPS origin, with no trailing slash
- `SOS_ALLOWED_RECIPIENTS` as a comma-separated list of approved E.164 numbers
- `SOS_DISPATCH_TOKEN` as a private random token at least 32 characters long

Enter the same private token in **Emergency Settings → Private Alert Dispatch Token** on each device that will send alerts. It is stored in that browser's local settings. The server requires the token, the allowed website origin, and an allowlisted recipient. Do not expose Twilio credentials or the dispatch token in `public/js/config.js`.

On Windows, generate a token locally with:

```powershell
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
[Convert]::ToBase64String($bytes)
$rng.Dispose()
```

The temporary Netlify Drop deployment is password-protected and expires unless claimed. The current local Express backend remains for local development; it should not be exposed publicly without equivalent authentication and abuse protections.

### Sending SMS and WhatsApp through Twilio

Emergency SMS and WhatsApp messages are sent by the backend to the phone numbers saved in Settings. Configure Twilio before real sending:

1. In `backend`, copy `.env.example` to `.env` and set your Twilio Account SID, Auth Token, SMS-capable Twilio phone number, and WhatsApp sender (`TWILIO_WHATSAPP_NUMBER=whatsapp:+<number>`). Keep `.env` private and never commit it.
2. Install backend dependencies with `npm install`, then start it with `npm start`.
3. Keep the web app and backend running on the same computer. The backend listens on `127.0.0.1:3001` by default.
4. Enable WhatsApp for the Twilio sender and ensure each recipient has opted in to WhatsApp messages. WhatsApp may require approved templates for business-initiated messages. Turn **Test Mode** off only when you intend to send real alerts. Twilio and carrier charges may apply.

The outcome tracker reports when Twilio accepts a message; that does not guarantee delivery. If the backend or channel is unavailable or not configured, the tracker shows a failure instead of claiming the alert was sent. **Test WhatsApp** sends a real, clearly labeled test message to the primary contact; it does not trigger an emergency alert.

---

## 📱 Native and Desktop Apps

The Flutter app is shared across Android phones/tablets, iPhone/iPad, macOS, and Windows. The browser PWA remains available on laptops and mobile devices as well.

#### Requirements
- Flutter SDK 3.0 or later
- Android builds: Android Studio / Android SDK
- iOS and macOS builds: macOS computer with Xcode; Apple signing is required for distribution
- Windows builds: Windows with Visual Studio 2022 and the **Desktop development with C++** workload

#### Add desktop targets to the existing Flutter project

The Android and iOS targets are already present. From `flutter_app`, generate the additional Windows and macOS platform projects, then fetch dependencies:

```bash
cd flutter_app
flutter create --platforms=windows,macos .
flutter pub get
```

Run on the connected or selected device:

```bash
flutter devices
flutter run -d <device-id>
```

Or build release artifacts:

```bash
flutter build apk                 # Android
flutter build ios                 # iPhone/iPad; macOS + Xcode required
flutter build macos               # macOS; macOS + Xcode required
flutter build windows             # Windows
```

For macOS, add `NSLocationUsageDescription` and `NSBluetoothAlwaysUsageDescription` to `macos/Runner/Info.plist` after generating the target. Apple App Store/TestFlight distribution additionally requires Apple Developer signing and App Store Connect setup. BLE gadget scanning is available on Android, iOS, and macOS; it is disabled on Windows where the selected Flutter BLE plugin has no Windows implementation.

The existing Android manifest and iOS `Info.plist` contain the mobile location, Bluetooth, SMS, and phone-intent declarations. The Android app also scans nearby Wi-Fi networks on demand and delegates joining Wi-Fi/hotspots and pairing classic audio devices to Android Settings. iOS does not provide equivalent general-purpose nearby Wi-Fi scanning to third-party apps. Native SMS and WhatsApp actions still use OS apps and may require confirmation; automatic Twilio SMS/WhatsApp sending is currently available in the web PWA when its separately configured backend is running.

---

### 2. React Native / Expo

#### Prerequisites:
- Node.js & npm / yarn
- Expo CLI

#### Running:
```bash
cd sos-guardian/react_native_app
npm install
npx expo start
```

---

## 🛡️ Reliability & Security Guarantees

1. **No Infinite GPS Blocking:**
   - If GPS coordinates cannot be locked within 5 seconds (e.g. inside tunnels or basements), the alert proceeds immediately with a fallback flag rather than delaying the alert.
2. **Transparent Platform Reporting:**
   - In accordance with Android and iOS security sandboxes, messaging and phone calls require OS-level intent launches. SOS Guardian **never simulates or falsely claims delivery** when an external messaging app has merely been opened.
3. **Accidental Press Mitigation:**
   - Configurable tap detection window (700–1000ms).
   - Configurable abort countdown (0–10 seconds) with audio siren and vibration feedback.
4. **Offline Resiliency:**
   - Direct cellular SMS (`sms:`) and Phone Dialing (`tel:`) function independently of internet connectivity. WhatsApp alerts warn gracefully if cellular data or Wi-Fi is unavailable.
5. **Privacy by Design:**
   - Contact details and incident history are stored securely in local device storage only.
