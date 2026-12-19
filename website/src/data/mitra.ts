export interface DownloadRow {
  id: "windows-exe" | "windows-zip" | "macos" | "linux";
  platform: string;
  fileLabel: string;
  notes: string;
  url: string;
  ctaLabel: string;
}

export const DOWNLOADS: DownloadRow[] = [
  {
    id: "windows-exe",
    platform: "Windows 10 and 11 (64-bit)",
    fileLabel: "Mitra-Setup.exe",
    notes: "Guided NSIS installer with license agreement, shortcuts, and automatic updates.",
    url: "https://github.com/VishalRaut2106/mitra/releases/latest/download/Mitra-Setup.exe",
    ctaLabel: "Download Installer",
  },
  {
    id: "windows-zip",
    platform: "Windows Portable",
    fileLabel: "Mitra-Windows-Portable.zip",
    notes: "Extract anywhere and launch Mitra.exe without installing.",
    url: "https://github.com/VishalRaut2106/mitra/releases/latest/download/Mitra-Windows-Portable.zip",
    ctaLabel: "Download ZIP",
  },
  {
    id: "macos",
    platform: "macOS (Apple silicon)",
    fileLabel: "Mitra-Mac-AppleSilicon.dmg",
    notes:
      "Drag Mitra to Applications and grant Mic, Screen, and Accessibility.",
    url: "https://github.com/VishalRaut2106/mitra/releases/latest/download/Mitra-Mac-AppleSilicon.dmg",
    ctaLabel: "Download DMG",
  },
  {
    id: "linux",
    platform: "Linux (x64)",
    fileLabel: "npm run dist:linux",
    notes:
      "Builds AppImage and .tar.gz for X11, GNOME Wayland, Hyprland, Sway, and niri.",
    url: "#build-cli",
    ctaLabel: "View Command",
  },
];

export interface CommandPreset {
  id: string;
  command: string;
  modeNote: string;
  intent: string;
  steps: string[];
  resultLabel: string;
  oneeState: "working" | "searching" | "happy" | "celebrate";
}

export const COMMAND_PRESETS: CommandPreset[] = [
  {
    id: "notepad",
    command: "Notepad kholo",
    modeNote: "Local offline launch",
    intent: "Opening Notepad directly with zero cloud latency.",
    steps: [
      "Parsed Hinglish intent locally",
      "Launched notepad.exe immediately",
    ],
    resultLabel: "Opened Notepad",
    oneeState: "happy",
  },
  {
    id: "youtube",
    command: "YouTube par Arijit Singh songs search karo",
    modeNote: "Browser search + context",
    intent: "Searching YouTube and remembering the site for follow-ups.",
    steps: [
      "Extracted target (YouTube) and query",
      "Opened results in default browser",
    ],
    resultLabel: "Searched YouTube",
    oneeState: "searching",
  },
  {
    id: "numbers",
    command: "Numbers dikhao",
    modeNote: "UI badge overlay",
    intent: "Labeling interactive buttons on screen 1 to 5.",
    steps: [
      "Mapped clickable window controls",
      "Rendered number badges ready for “4 pe click karo”",
    ],
    resultLabel: "Numbers 1–5 active",
    oneeState: "working",
  },
  {
    id: "scroll",
    command: "Neeche scroll karo",
    modeNote: "Viewport control",
    intent: "Scrolling active window smoothly.",
    steps: ["Detected downward scroll phrase", "Scrolled active page cleanly"],
    resultLabel: "Scrolled down",
    oneeState: "celebrate",
  },
];

export const SCREEN_GALLERY = [
  {
    id: "dashboard",
    label: "Home Hub",
    title: "Home Dashboard",
    caption:
      "Editable Fast Tasks, live voice status wave, and Light/Dark toggle.",
    image: "./media/dashboard.png",
    width: 1060,
    height: 738,
  },
  {
    id: "voice",
    label: "Hey Mitra",
    title: "Wake Phrase Controls",
    caption:
      "Run “Hey Mitra” locally in strict offline mode or start live AI voice.",
    image: "./media/voice.png",
    width: 1060,
    height: 738,
  },
  {
    id: "connections",
    label: "Connections",
    title: "AI Providers & Ollama",
    caption:
      "Switch Gemini Live, OpenAI, Codex, OpenRouter, or local Ollama anytime.",
    image: "./media/connections.png",
    width: 1060,
    height: 738,
  },
  {
    id: "island",
    label: "Dynamic Island",
    title: "Movable Dynamic Island",
    caption: "Summon anywhere with Ctrl + Space and drag across monitors.",
    image: "./media/bar-settings.png",
    width: 448,
    height: 520,
    secondaryImage: "./media/floating-bar.png",
    secWidth: 460,
    secHeight: 132,
  },
  {
    id: "cards",
    label: "Status HUD",
    title: "Status Notification Cards",
    caption:
      "Translucent corner cards show Listening and Done states unobtrusively.",
    image: "./media/card-listening.png",
    width: 440,
    height: 152,
    secondaryImage: "./media/card-done.png",
    secWidth: 440,
    secHeight: 152,
  },
];

export const DPI_PROFILES = [
  {
    id: "100",
    scale: "100%",
    dpi: "96 DPI",
    ratio: "1.00× exact",
    grid: "1920 × 1080",
  },
  {
    id: "125",
    scale: "125%",
    dpi: "120 DPI",
    ratio: "1.25× calibrated",
    grid: "1536 × 864 DIP",
  },
  {
    id: "150",
    scale: "150%",
    dpi: "144 DPI",
    ratio: "1.50× calibrated",
    grid: "2560 × 1600 Phys",
  },
  {
    id: "175",
    scale: "175%",
    dpi: "168 DPI",
    ratio: "1.75× calibrated",
    grid: "2880 × 1800 Phys",
  },
];

export const AI_MODES = [
  {
    id: "direct",
    label: "Direct Voice",
    providers: [
      "Gemini Live (4 / 3.8)",
      "OpenAI Realtime (2.1)",
      "Gemini via OpenRouter",
    ],
    behavior: "Low-latency spoken microphone and display streaming.",
  },
  {
    id: "vision",
    label: "Vision + Text",
    providers: [
      "ChatGPT via Codex",
      "OpenAI / Gemini / DeepSeek",
      "OpenRouter & Vercel Gateway",
    ],
    behavior: "Local dictation paired with high-resolution display targeting.",
  },
  {
    id: "local",
    label: "100% Offline",
    providers: [
      "Ollama (keep_alive: 15m)",
      "Qwen3-VL 2B + Local Whisper",
      "Custom OpenAI Vision API",
    ],
    behavior: "Pre-warmed for 4–8 GB VRAM with 960 px vision compression.",
  },
];

export const FAQS = [
  {
    q: "Can Mitra work without an API key?",
    a: "Yes. Built-in Hinglish and English commands open apps, search YouTube or Google, scroll windows, label UI controls, and take screenshots offline with zero API keys.",
  },
  {
    q: "How are keys protected and updates delivered?",
    a: "Keys are encrypted with OS credential storage (DPAPI, Keychain, libsecret). Updates verify GitHub Release SHA-512 manifests directly inside the app.",
  },
  {
    q: "How does Windows DPI calibration avoid cursor drift?",
    a: "Mitra reads GetCursorPos against Chromium DIP scaling on startup so clicks land accurately on 125%, 150%, and 175% laptop displays.",
  },
];
