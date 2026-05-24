<div align="center">
  <h1>PassVault 🔒</h1>
  <p>A beautiful, fully-local, military-grade password manager with seamless browser autofill.</p>
</div>

PassVault is an advanced offline password manager designed to keep your credentials strictly on your local machine. It combines a stunning, modern desktop application with a lightweight browser extension that automatically detects, saves, and autofills your passwords across all major browsers.

## ✨ Features

- **Local Storage First:** Your data never leaves your machine. No cloud servers, no third-party breaches.
- **Military-Grade Security:** Utilizes AES-256-GCM encryption with PBKDF2 key derivation.
- **Intelligent Auto-Save:** The browser extension automatically detects when you log in to a new site and prompts you to save the credential.
- **Seamless Autofill:** Injects a secure, floating 🔒 icon into password fields to instantly fill your saved credentials.
- **Auto-Lock:** Secures your vault after 15 minutes of inactivity to prevent unauthorized access.
- **Modern Experience:** A lightning-fast, premium glassmorphic dark-mode interface.

## 🛠️ Tech Stack

This project is built using a modern, lightweight, and fast tech stack:

| Component | Technology | Description |
| :--- | :--- | :--- |
| **Core Engine** | Electron / Node.js | Handles secure file reading/writing and the Native Messaging IPC server. |
| **Interface** | React / Vite | A lightning-fast, glassmorphic frontend UI. |
| **Extension** | Manifest V3 | Browser extension for form detection, auto-saving, and autofill. |
| **Cryptography** | Web Crypto API | Handles AES-256-GCM encryption and secure password hashing. |
| **Data Storage** | Local System | Stores the encrypted `vault.enc` directly in the OS application data directory. |

## 📦 Data Sources

- **Local Vault:** The encrypted `vault.enc` file stored locally.
- **Browser DOM:** Content scripts safely inspect login forms to auto-detect and capture credentials upon submission.

## 🧪 Quick Start Guide

Follow these steps to get PassVault running on your local machine in minutes.

### 1. Prerequisites

Ensure you have [Node.js](https://nodejs.org/) installed.

### 2. Clone & Install

```bash
# Clone the repository
git clone https://github.com/EmadMS/PassVault.git

# Navigate to the desktop folder
cd PassVault/desktop

# Install dependencies
npm install
```

### 3. Run the App

```bash
npm run electron:dev
```

### 4. Install the Extension

1. Open Chrome, Brave, or Edge and navigate to `chrome://extensions`.
2. Enable **Developer mode** (top right corner).
3. Click **Load unpacked** and select the `PassVault/extension` folder.
4. **Crucial Step:** Open a terminal in the root `PassVault` folder and run the Native Messaging installer so the extension can talk to the desktop app:
```bash
./install-host.sh
```

*Note for Safari Users: You can generate a Safari-compatible Xcode extension project by running `./create-safari-extension.sh` (requires the full Xcode app).*

## 🔮 Future Roadmap

- [ ] **Biometric Unlock:** Support for Touch ID / Face ID.
- [ ] **Mobile App:** Companion apps for iOS and Android.
- [ ] **Passkey Support:** Store and use WebAuthn passkeys natively.
- [ ] **Cloud Sync (Optional):** Opt-in, End-to-End Encrypted sync using a personal cloud provider (Google Drive / iCloud).

<div align="center">

Secure your digital life locally.

Created by EmadMS & msyed

</div>
