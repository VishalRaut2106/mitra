<div align="center">

<img src="assets/mitra.png" width="96" alt="Mitra logo" />

# Mitra

**Bolo. Mitra kar dega.**

Control your desktop in **Hindi, English, or Hinglish** (plus 100+ languages). Ask Mitra to open apps,search YouTube or Google, type notes, click buttons by number, or run multi-step screen tasks while you keep your hands free.

[![Download for Windows](https://img.shields.io/badge/Download-Windows-2563eb?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/VishalRaut2106/mitra/releases/latest/download/Mitra-Setup.exe)
[![Download for Mac](<https://img.shields.io/badge/Download-Mac%20(Apple%20silicon)-111111?style=for-the-badge&logo=apple&logoColor=white>)](https://github.com/VishalRaut2106/mitra/releases/latest/download/Mitra-Mac-AppleSilicon.dmg)
[![Latest Release](https://img.shields.io/github/v/release/VishalRaut2106/mitra?style=for-the-badge&logo=github&logoColor=white&label=Latest%20Release&color=6b5b4b)](https://github.com/VishalRaut2106/mitra/releases/latest)
[![Total Downloads](https://img.shields.io/github/downloads/VishalRaut2106/mitra/total?style=for-the-badge&label=Downloads&color=2c7a5b)](https://github.com/VishalRaut2106/mitra/releases)

<img src="media/hero.png" width="1000" alt="Mitra desktop dashboard, Dynamic Island floating bar, and status cards" />

<sub>Mitra Desktop Hub · Dynamic Island · Live status notifications</sub>

<br /><br />

<a href="media/mitra-promo.mp4">
  <img src="media/promo-preview.png" width="900" alt="Watch the Mitra 24-second promotional launch film" />
</a>

<sub>▶ <a href="media/mitra-promo.mp4">Watch Launch Film (24s · 1080p MP4)</a> — Hey Mitra wake commands, Dynamic Island, Auto-DPI &amp; Fail-Closed Guard</sub>

</div>

## Download

| Platform                   | File                                                                                                                                                                                                                                                        | Notes                                                                                              |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| **Windows 10/11** (64-bit) | [![Mitra-Setup.exe](https://img.shields.io/badge/Installer-Mitra--Setup.exe-2563eb?style=flat-square&logo=windows&logoColor=white)](https://github.com/VishalRaut2106/mitra/releases/latest/download/Mitra-Setup.exe)              | Guided NSIS installer with MIT license agreement, Desktop &amp; Start menu shortcuts.             |
| **Windows** (portable)     | [![Mitra-Windows-Portable.zip](https://img.shields.io/badge/Portable-Mitra--Windows--Portable.zip-0284c7?style=flat-square&logo=windows&logoColor=white)](https://github.com/VishalRaut2106/mitra/releases/latest/download/Mitra-Windows-Portable.zip)      | Unzip anywhere and run `Mitra.exe`. No install required.                                           |
| **macOS** (Apple silicon)  | [![Mitra-Mac-AppleSilicon.dmg](https://img.shields.io/badge/Apple%20Silicon-Mitra--Mac--AppleSilicon.dmg-111111?style=flat-square&logo=apple&logoColor=white)](https://github.com/VishalRaut2106/mitra/releases/latest/download/Mitra-Mac-AppleSilicon.dmg) | Open the disk image and drag Mitra to Applications.                                                |
| **Linux** (x64)            | [![Build Linux](https://img.shields.io/badge/Source-npm%20run%20dist%3Alinux-ea580c?style=flat-square&logo=linux&logoColor=white)](#build-from-source)                                                                                                      | Produces `AppImage` and `.tar.gz`. Supports X11, GNOME Wayland (portal), Hyprland, Sway, and niri. |

[![All Releases](https://img.shields.io/badge/All%20Releases-GitHub-374151?style=for-the-badge&logo=github&logoColor=white)](https://github.com/VishalRaut2106/mitra/releases)
[![Latest Live Release](https://img.shields.io/github/v/release/VishalRaut2106/mitra?style=for-the-badge&logo=github&logoColor=white&label=Latest%20Live%20Release&color=6b5b4b)](https://github.com/VishalRaut2106/mitra/releases/latest)

### Updates

The version badge next to the **Mitra** logo checks GitHub Releases automatically and turns into **Update** when a new version is available. Click it to download and verify the update (SHA-512 manifest check) and follow the progress (`Update · XX%`). Stop any active task before restarting. For the portable edition, extract the new ZIP into a fresh folder.

### First launch

Windows builds are unsigned and macOS builds are ad-hoc signed (not notarized). Verify the source and release checksums before opening. On macOS, drag Mitra into **Applications** and grant **Microphone**, **Screen Recording**, and **Accessibility** permissions when prompted.

## What Mitra can do

- **Hands-free wake word ("Hey Mitra"):** On Windows, say **"Hey Mitra"**, **"Hi Mitra"**, **"Hello Mitra"**, or **"Okay Mitra"**. A soft synthesized chime tells you Mitra is listening. Choose between **Local commands** (offline, 30-second follow-up window) or **Start AI voice after wake**.
- **Hindi, English & Hinglish:** Built-in Hinglish and Devanagari command understanding — _"Notepad kholo"_, _"YouTube par Arijit Singh ke songs search karo"_, _"Neeche karo"_, _"Numbers dikhao"_, or _"6 pe click karo"_ work alongside English. Choosing **Hinglish** converts Devanagari replies into natural Romanized Hinglish.
- **Sees your screen & Show numbers:** Connects to vision-capable AI models to find buttons, links, and inputs on your primary display, or runs locally with **"Show numbers"** to overlay numbered tags over clickable controls.
- **Human-like mouse & safety guard:** Moves the pointer along a natural minimum-jerk curve with Fitts's law timing and subtle overshoot settling, checks whether the screen actually changed after each step, and automatically pauses if you move the mouse.
- **Dynamic Island (`Ctrl + Space`):** Summon the translucent floating command bar from anywhere to type a command, dictate, switch models, or adjust settings without leaving your current window.
- **Customizable Fast Tasks:** Edit the three quick-action tiles on the Home screen with your own title, command (in Hindi, English, or Hinglish), icon, and optional one-click auto-run.
- **Flexible Approvals:** Choose **Sensitive actions** (moving, sending, buying, deleting), **Every click and keystroke**, or **Never asks (Hands-free)** in **Connections → Approvals** or **Settings → Ask before**. Press **Esc** or **Stop** anytime to cancel.

## Getting started

1. **Install & launch** Mitra from the links above (or run from source).
2. **Try built-in local commands right away** — no API key is required for opening common apps, scrolling, YouTube/Google searches, or showing screen numbers.
3. **Connect an AI (optional, for full screen vision & voice):**
   - Go to **Connections → Add API key** to connect **Gemini Live** (recommended for live voice + screen), **OpenAI / OpenAI Realtime**, **OpenRouter**, **Vercel AI Gateway**, **DeepSeek**, or **TrustedRouter**.
   - Or sign in to **ChatGPT via Codex**, click **Connect server** for **Ollama** (`http://localhost:11434/v1`) / any OpenAI-compatible vision API, or download the **On-device AI** (`Qwen3-VL 2B` + local Whisper).
4. **Enable "Hey Mitra"** (Windows): Open **Voice**, choose **Local commands** or **Start AI voice after wake**, and click **Enable "Hey Mitra"**.
5. **Talk or type:**
   - _"Notepad kholo"_
   - _"YouTube par lofi music search karo"_
   - _"Show numbers"_ → _"6 pe click karo"_
   - _"Is page ko neeche scroll karo"_
   - _"Open Chrome and check the weather"_

## Supported AI & Local Connections

| Mode                        | Providers / Models                                                                                                                                                   | Voice & Screen Behavior                                                                                                     |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| **Direct Live Voice**       | **Google Gemini Live** (`gemini-4-live`, `gemini-3.8-live`), **OpenAI Realtime** (`gpt-realtime-2.1`), **Gemini via OpenRouter**                                     | Streams microphone audio and primary display to your chosen provider.                                                       |
| **Vision + Text**           | **ChatGPT via Codex**, **OpenAI** (`gpt-6.1-terra`, `gpt-6.2-sol`), **Google Gemini** (`gemini-4-neon`), **OpenRouter**, **Vercel**, **DeepSeek**, **TrustedRouter** | Voice stays local via dictation; screenshots and text prompts go to the model.                                              |
| **Self-Hosted / Local AI**  | **Ollama** (`http://localhost:11434/v1`), **Custom OpenAI-compatible vision API**, **On-device AI** (`Qwen3-VL 2B` via `llama-server` + local `whisper-server`)      | Runs on your machine or private server. Custom endpoints are verified with `/models` and a synthetic two-color vision test. |
| **Built-in Local Commands** | No AI provider required                                                                                                                                              | Offline app launching, browser searches, scrolling, tab switching, screenshots, recording, and numbered UI targeting.       |

## Built-in Commands & Desktop Tasks

Mitra executes common commands instantly before calling any cloud model:

- **Apps & Folders:** _"Open Notepad"_ / _"Notepad kholo"_, _"Chrome kholo"_, _"Calculator khol do"_, _"Open Settings"_, _"Open Downloads / Desktop / Documents"_
- **YouTube & Google Search:** _"YouTube par AI tutorials search karo"_, _"Google par weather search karo"_ (remembers the last site for follow-ups like _"Ab usmein lo-fi beats search karo"_)
- **Scrolling & Tabs:** _"Scroll down"_ / _"Neeche karo"_, _"Scroll up"_ / _"Upar karo"_, _"Agla tab"_, _"Pichla tab"_, _"Naya tab"_
- **Screen Numbers & Pointer:** _"Show numbers"_ / _"Numbers dikhao"_ followed by _"Click 6"_ / _"6 pe click karo"_, or _"Point to the Search button"_
- **Typing & Shortcuts:** _"Likho kal 10 baje meeting hai"_, _"Press Command A"_, _"Copy selection"_
- **Screenshots & Recording:** _"Take a screenshot"_ (copies primary display to clipboard), _"Record 10"_ (saves a 10-second WebM recording in your **Videos** folder)
- **Voice Session Control:** _"Go to sleep"_ returns wake mode to standby; _"Stop"_ or _"Ruko"_ stops listening and cancels the active task.

## Screenshots

| Home Dashboard                                               | Voice Settings                                                                            |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| <img src="media/dashboard.png" alt="Mitra Home dashboard" /> | <img src="media/voice.png" alt="Mitra Voice settings and Hey Mitra wake configuration" /> |

| Connections                                                                     | Activity Log                                              |
| ------------------------------------------------------------------------------- | --------------------------------------------------------- |
| <img src="media/connections.png" alt="Mitra AI Connections and Ollama setup" /> | <img src="media/activity.png" alt="Mitra Activity log" /> |

| Dynamic Island                                                                | Dynamic Island Settings                                                         |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| <img src="media/floating-bar.png" alt="Mitra Dynamic Island working state" /> | <img src="media/bar-settings.png" alt="Mitra Dynamic Island inline settings" /> |

| Listening Status Card                                                                 | Done Status Card                                                            |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| <img src="media/card-listening.png" alt="Mitra Listening status notification card" /> | <img src="media/card-done.png" alt="Mitra Done status notification card" /> |

## Headless CLI

Mitra also includes a headless CLI (`app/headless/cli.js`) for running single requests or piped stdin commands in terminal automation:

```bash
node app/headless/cli.js --provider openrouter --json "Take a screenshot"
```

Supported CLI providers: `openrouter`, `vercel`, `custom`, `ollama`, and `chatgpt` (via `--provider`), with `--model`, `--json` (NDJSON events on stdout), and `--slow` flags.

## Privacy and Safety

- **No analytics or telemetry:** Mitra does not send usage analytics to third-party trackers. Recent activity logs stay on your device and are cleared when you exit.
- **OS-encrypted API keys:** Saved API keys are encrypted with your operating system's credential store (`Electron safeStorage` — Windows DPAPI, macOS Keychain, or Linux `libsecret`) and stripped from child-process environments.
- **Local wake-word recognition:** _"Hey Mitra"_ and built-in local commands run locally via Windows Speech Recognition; no audio leaves your computer until you start an AI voice session.
- **Hands-free caution:** When **Approvals** is set to **Never asks (Hands-free)**, Mitra executes clicks, typing, and shortcuts without pausing to confirm. Keep your screen in view, close sensitive windows before sharing, move your mouse to auto-pause, or press **Esc** to stop immediately.

## Project Structure

```text
mitra/
├── app/                 # Electron main process, UI windows, AI providers, voice & Hinglish parser
│   ├── controls/        # Cross-platform input drivers (Win/Mac/Linux), action guards, number labels
│   └── headless/        # Terminal headless runner & CLI
├── assets/              # App icons (mitra.png, icon.png, icon.svg, tray icons)
├── media/               # Launch video, README preview, and UI screenshots
├── packaging/           # macOS entitlements and Linux compositor helpers
├── scripts/             # Start wrapper, local Whisper/Llama setup, verification & smoke scripts
└── test/                # Node test suite (node --test)
```

## Build from source & contribute

Requires [Node.js 22.13+](https://nodejs.org) and Git. See [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

```bash
git clone https://github.com/vishalraut2106/mitra.git
cd mitra
npm ci
npm start            # launch Mitra in development
npm run test:ci      # run the CI test suite
npm run pack         # build unpacked app directory
```

Build platform installers into `dist/`:

```bash
npm run whisper && npx electron-builder --win --x64 --publish never  # Windows installer & portable zip
npx electron-builder --mac dmg zip --arm64 --publish never           # macOS (run on macOS)
npm run dist:linux                                                   # Linux AppImage & tar.gz
```

Pull requests targeting `main` run automated checks via [.github/workflows/ci.yml](.github/workflows/ci.yml). Releases for Windows and macOS are built automatically by GitHub Actions when a new version is pushed to `main`, a matching `v*` tag (e.g., `v1.0.0`) is pushed, or when **Run workflow** is triggered in the Actions tab. See [.github/workflows/release.yml](.github/workflows/release.yml).

---

<div align="center">

### Made with ❤️ by **Vishal Raut**

GitHub: [**@VishalRaut2106**](https://github.com/vishalraut2106) · Instagram: [**@vishalraut2106**](https://www.instagram.com/vishalraut2106/) · X: [**@vishalraut2106**](https://x.com/vishalraut2106)

<sub>Released under the [MIT License](LICENSE).</sub>

</div>
