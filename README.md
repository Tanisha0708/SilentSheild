# 🚨 Emergency Health Assistance System — PWA

A **fully browser-based** Progressive Web App that runs on Vercel and installs
on any Android or iOS phone like a native app. No Android Studio. No app store.

---

## ⚡ Deploy to Vercel in 3 Steps

### Option A — One-Click via GitHub (Recommended)

1. **Push this folder to GitHub**
   ```bash
   cd emergency-pwa
   git init
   git add .
   git commit -m "Emergency Health PWA"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/emergency-health-pwa.git
   git push -u origin main
   ```

2. **Import on Vercel**
   - Go to → https://vercel.com/new
   - Click **"Import Git Repository"**
   - Select your repo
   - Framework: **Next.js** (auto-detected)
   - Click **Deploy** ✅

3. **Install as app on your phone**
   - Open the Vercel URL in **Chrome (Android)** or **Safari (iOS)**
   - Android: tap ⋮ → **"Add to Home Screen"**
   - iOS: tap Share → **"Add to Home Screen"**
   - The app icon appears on your home screen — works like a native app!

---

### Option B — Vercel CLI

```bash
cd emergency-pwa
npm install
npx vercel          # Follow prompts → deployed in ~60 seconds
```

### Option C — Local Development

```bash
cd emergency-pwa
npm install
npm run dev         # Opens http://localhost:3000
```

> **Note:** DeviceMotion (fall/shake) requires HTTPS in production.
> Vercel provides HTTPS automatically. Localhost also works for testing.

---

## 📱 Features (All Browser-Native, No App Store)

| Feature | Browser API Used | Works Offline? |
|---------|-----------------|----------------|
| Fall Detection | `DeviceMotionEvent` (accelerometer) | ✅ Yes |
| Shake SOS | `DeviceMotionEvent` | ✅ Yes |
| Voice Trigger | `SpeechRecognition` (Web Speech API) | Partial* |
| GPS Location | `Geolocation API` | ✅ Cached |
| SMS Alerts | `sms:` deep link | ✅ Yes |
| Phone Calls | `tel:` deep link | ✅ Yes |
| TTS Audio | `SpeechSynthesis` | ✅ Yes |
| Notifications | Web Push API | ✅ Yes |
| Offline Mode | Service Worker (PWA) | ✅ Yes |

*Voice recognition works offline on Android with offline language pack installed.

---

## 🎮 How to Use

### Emergency Triggers
| Action | What Happens |
|--------|-------------|
| Press 🆘 SOS button | 10-second countdown then SMS sent |
| Shake phone 4× rapidly | Instant SOS (no countdown) |
| Say "help" / "emergency" | Instant SOS (no countdown) |
| Fall detected | 10-second countdown → say "cancel" or press button |

### Cancelling an Alert
- Press **"I'M OKAY — CANCEL"** button
- Or say **"cancel"** / **"okay"**
- Or shake/move the phone during countdown

### SMS Format Sent to Contacts
```
🚨 Emergency! I need immediate help.
My location: https://maps.google.com/?q=18.5204,73.8567 (18.52040,73.85670)
```

### Hospital SMS Format
```
🚨 Emergency Alert! A person may be injured and needs immediate assistance.
Location: https://maps.google.com/?q=18.5204,73.8567
```

---

## ⚙️ Settings

All settings are saved to `localStorage` and persist across sessions:

| Setting | Default | Description |
|---------|---------|-------------|
| Fall Threshold | 22 m/s² | Acceleration spike to trigger phase 1 |
| Shake Threshold | 18 m/s² | Per-shake spike magnitude |
| Shakes Required | 4 | Number of shakes to trigger SOS |
| Countdown Timer | 10s | Seconds before alert dispatches |
| Hospital Alerts | ON | Send SMS to nearby hospitals |
| Demo Mode | ON | Use test numbers only |

---

## 🧠 Smart Fall Detection (3-Phase)

```
Phase 1 → Acceleration spike > 22 m/s² (impact)
           ↓ reject if spike < 300ms (phone drop)
Phase 2 → Rotation rate accumulated > 120° (device tumbled)
           ↓ timeout reset if no phase 2 within 8s
Phase 3 → Average acceleration < 11 m/s² for 1.5s+ (lying still)
           ↓
CONFIRMED FALL → Start 10-second countdown
```

---

## 🔐 Permissions Requested

| Permission | Why |
|-----------|-----|
| Motion & Orientation | Fall and shake detection |
| Microphone | Voice keyword detection |
| Geolocation | Include GPS in SOS message |
| Notifications | Show alert on lock screen |

All permissions are requested **only when you tap START**.

---

## 📂 File Structure

```
emergency-pwa/
├── src/
│   ├── app/
│   │   ├── layout.tsx        # Root layout + fonts
│   │   ├── page.tsx          # Main app (tabs: Home, Contacts, Settings, History)
│   │   └── globals.css       # Tailwind + custom styles
│   ├── components/
│   │   ├── SOSButton.tsx     # Giant pulsing panic button + countdown ring
│   │   ├── SensorGrid.tsx    # Live accelerometer / GPS display
│   │   ├── ContactsPanel.tsx # Add/remove emergency contacts
│   │   ├── SettingsPanel.tsx # Toggle features + sensitivity sliders
│   │   └── EventLog.tsx      # Alert history log
│   ├── hooks/
│   │   └── useStore.ts       # React bindings for global store
│   └── lib/
│       ├── engine.ts         # All detection logic (fall/shake/voice/GPS/SMS)
│       └── store.ts          # Global state (pub-sub, localStorage persistence)
├── public/
│   └── manifest.json         # PWA manifest (installable)
├── vercel.json               # Vercel deployment + Permissions-Policy headers
├── next.config.js            # Next.js + PWA (next-pwa)
├── tailwind.config.ts        # Design tokens + animations
└── package.json
```

---

## ❓ FAQ

**Q: Does it work without internet?**
A: Yes — once installed as a PWA, the app works offline. SMS uses `sms:` deep links
   which open your native Messages app (no internet needed). GPS and TTS also work offline.

**Q: Why does SMS open my Messages app instead of sending automatically?**
A: Browsers cannot send SMS directly for security reasons. The app opens your native
   Messages app with the message pre-filled — you tap Send. On most Android phones this
   happens automatically in one tap.

**Q: Does fall detection work when the screen is off?**
A: Partially. Modern browsers throttle JS when the screen is off. For best results:
   - Keep the screen on while monitoring (use a screen-on setting)
   - Or use the PWA installed mode (better background performance)
   - For guaranteed background operation, the Android native app is recommended.

**Q: Does voice detection work in the background?**
A: Chrome's Web Speech API stops when the tab is not active. The app restarts it
   automatically when you return to the tab. For always-on voice, use the native app.

**Q: How do I add real hospital numbers?**
A: Open `src/lib/engine.ts` and edit the `DEMO_HOSPITALS` array with real numbers.
   Turn off Demo Mode in Settings once real numbers are added.
