# Tesroid

**Tesla-Optimized Self-Hosted Cloud Browser Streaming System**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> **About this fork:** This is an English-language fork of [RanasGenoa/Tesroid](https://github.com/RanasGenoa/Tesroid). The in-app UI, defaults (`en-US`, US streaming services) and this README are in English. The Quick Start ([docs/QUICKSTART.md](docs/QUICKSTART.md)), networking ([docs/NETWORK.md](docs/NETWORK.md)) and Unraid ([DEPLOY-UNRAID.md](DEPLOY-UNRAID.md)) guides are in English. The remaining pages under `docs/` are still in Japanese.
>
> The prebuilt image `ghcr.io/ranasgenoa/tesroid:latest` is the original Japanese build. To get the English UI, build from this source with `docker compose up -d --build`.

Tesroid streams the screen and audio of Google Chrome, running in Docker on your own home server (Linux / NAS / Windows Docker Desktop), to **your Tesla's built-in browser, where you can watch and control it entirely by touch**. It is a self-hosted remote browser.

Once you're in the car, just open a bookmark in the stock browser. No phone, no tethering: over the car's own Premium Connectivity you get your usual YouTube and other video services on the in-car display.

<p align="center">
  <img src="docs/assets/hero-playback.jpg" alt="Video playback in the Tesla in-car browser with the always-visible top HUD (LIVE indicator)" width="760" />
</p>

---

## What it does (why you might like it)

Tesroid is built around one idea: **easy, clean, stable video in the car**.

1. **Free, apart from your own hosting costs**
   - It's open source (MIT license). No app fees, no subscription, no ads.
   - All you pay for is what you already run at home: a Linux PC, NAS or Windows PC (plus, if you want one, a custom domain for a few dollars a year).
2. **Built for video, and for bad signal**
   - It works around the Tesla browser's behavior of stopping video once you shift into D or R, so passengers can keep watching video and web content while the car is moving (see note 1 below).
   - To ride out tunnels and patchy coverage, it keeps **up to 30 s of read-ahead buffer on the client plus up to 10 s held on the server (40 s total), and catches up automatically**. If the connection drops for more than 10 s, the server pauses generation and waits. When you want to get back to real time, tap the **`LIVE`** button to jump to the latest position.
   - A purpose-built HUD makes it easy to use in the car: front and rear screens can watch together, favorites are easy to hit one-handed, and there's a dedicated YouTube search bar.

   <img src="docs/assets/hud-buffer-gauge.png" alt="Two-layer buffer gauge on a poor connection (Local 5.3s / Server 5.1s)" width="460" />
   <br /><sub>▲ Two-layer buffer display during a slow connection (light blue: Local buffer on the car / orange: Server buffer)</sub>
3. **Nothing to launch, nothing to set up each time**
   - No phone app, no screen mirroring or casting to reconnect.
   - Open your server's URL in the car's browser, enter your PIN, and a few seconds later you're back where you left off.
   - When you close the browser and walk away, the server automatically goes to sleep (0% CPU/GPU load), so there's nothing to manage.
4. **Uses none of your phone's data (Premium Connectivity only)**
   - No tethering or Wi-Fi sharing. The car's own browser talks directly to your home server.
   - Your phone's data and battery are untouched. Everything runs over the Tesla's **Premium Connectivity** alone.
5. **No redistribution of content**
   - It doesn't rebroadcast video or publish anything to anyone else, and it carries no pirated content. It is **a private, one-to-one remote connection that shows your own browser at home on your own car's display**.
6. **Your logins never leave your hands**
   - You don't hand your Google or YouTube account, cookies or watch history to any third-party cloud.
   - Login state and browser settings live only on your own server (in a Docker volume), and the source code is fully open. Security measures for public exposure include PIN authentication and an automatic emergency stop after 10 failed attempts in a row.

> [!NOTE]
> Note 1: Only passengers (never the driver) should look at or touch the screen while the car is moving. See the [Safe driving warning](#license--disclaimer) at the end.

---

## Who it's for

### A good fit if you...

- **Like the points above.**
  - You'd rather not rely on sketchy outside services or subscriptions, you don't want to give your logins to a cloud, and you want a free, hassle-free way to watch video in the car.
- **Want to get away from tethering and per-trip setup.**
  - You want to get in the car and have everything work with just the display and Premium Connectivity, with no fiddling with your phone each time.
- **Know your way around networking and servers, and like to tinker.**
  - You can run Docker on a home Linux machine, mini PC, NAS or Windows PC (Docker Desktop), and publish it over HTTPS with Cloudflare Tunnel or a reverse proxy. (There's also a beginner-friendly [Quick Start guide](docs/QUICKSTART.md).)

### Looking for MCU2 (Intel Atom) testers and contributors

- Tesroid is currently tuned mainly for **MCU3 (AMD Ryzen cars)**, where it runs smoothly at 30/60 fps.
- On **MCU2 (Intel Atom cars)** the in-car browser doesn't have much processing headroom, so it can get sluggish. There are mitigations, such as the lightweight 2-second buffer setting, but it hasn't been tuned enough on real cars yet.
- If you **own an MCU2 car, or are a developer who would like to help collect debug logs and make it lighter and faster**, you're very welcome to join in. Please report how it runs in an Issue or send improvements as a Pull Request.

---

## Using it in the car & signing in

Open your server's URL in the car's browser and you'll see a full-screen PIN screen. Enter your PIN (4-8 digits) to connect, and you're looking at Chrome running at home.

For comfortable use on the Tesla display (15/17 inch), there's an **always-visible HUD (heads-up display)** along the top of the screen.

```text
[ Top HUD ] ── [Power] [15ms / 60FPS] [LIVE] [60FPS] [2.0M] ── [YouTube search] [Keyboard] [Back] [Home] [Favorites] [Settings]
  │
  ├── (tap the YouTube search button to expand; only shown while on YouTube)
  │    [ YouTube search drawer ] ── [ search term / URL field ] [Search] [Close]
  │
  ├── (tap the keyboard button to expand)
  │    [ Keyboard bar ] ── [ input field (opens the Tesla keyboard) ] [Send] [Enter] [BS] [Tab] [Close]
  │
  └── (tap the favorites button to expand)
       [ Favorites drawer ] ── [+ Add current page] [Edit / Manage] [Close]
                           ── [YouTube (Home)] [Netflix] [Hulu] ...
```

![The fixed top HUD on YouTube, with the dedicated search icon](docs/assets/youtube-browse.jpg)
*▲ The fixed-width top HUD (on YouTube, a dedicated search button appears on the right)*

### 1. Basics (touch & navigation)
- **Tap / swipe**: tap video thumbnails and buttons right on the screen. Swipe up and down to scroll with momentum.
- **Back / Home**: go back in browser history, or jump straight to the site you set as "Home" in your favorites (YouTube by default).
- **YouTube search button**: while you're on YouTube, a magnifying-glass icon appears at the start of the right side of the HUD. Tap it to open the search drawer and send a search term or URL using the car's keyboard. It hides itself on other sites.
- **LIVE button**: skips the catch-up buffer after a temporary network drop and forces a resync to the latest low-latency live picture.
- **Quality & rate**: switch between `24 / 30 / 60 FPS` (`24 / 30 FPS` on the lightweight profile) and `0.25M - 2.0M` bitrate with a single tap.
- **Buffer depth, audio quality and full reset (Settings button)**: tune the read-ahead buffer (off to 30 s) and audio bitrate (128k-320k) to match your drive. At the bottom of the "General & Streaming" tab you can also wipe all saved data and start over from the onboarding guide.

![Settings dialog, "General & Streaming" tab (touch pickers, changes apply instantly, VAAPI status)](docs/assets/settings-console.jpg)
*▲ Settings & admin console, "General & Streaming" tab (every option uses a touch picker and applies immediately)*

### 2. Favorites and home page
From the **Favorites button (star icon)** in the top HUD, you can switch to streaming services and your usual sites in one or two taps.

- **Switching sites**: open the Favorites drawer and tap a site. It opens right away and the drawer closes by itself.
- **Adding the current page**: tap **"+ Add current page"** at the top of the drawer to save the open page's title and URL.
- **Editing, reordering and changing Home**:
  - Open the manager from **"Edit / Manage"** in the drawer (or from the Settings button at the right end of the HUD -> **"Browser"** tab).
  - You can add, edit and delete sites, reorder them, switch **"Set as home"**, and **reset to the default presets**.
  - Everything is stored on the server (`/data/settings.json`), so favorites you set up ahead of time from your phone or PC show up in the car, and the page the container opens at startup follows whichever site you set as Home.
- **Global and per-site User-Agent (UA)**:
  - In the Settings **"Browser"** tab you can pick a global UA that applies to every site (Standard, Windows, Android, or up to 20 custom presets you add), and a separate UA for each favorite by its display name. (In the default presets, Plex is assigned a Windows UA.)
  - Changes apply instantly over CDP without restarting Chrome, and the UA switches automatically when you navigate to a different site.

![One-tap switching grid in the Favorites drawer](docs/assets/favorites-drawer.jpg)
*▲ The Favorites drawer (switch video sites in one or two taps, or save the current page)*

### 3. Signing in to Google / YouTube (how to type)
The Tesla browser doesn't open the car's keyboard when you tap the video canvas. To sign in or search, do this:

1. Tap the **"Sign in"** button on screen to open the Google sign-in page.
2. Tap the **keyboard button** in the top HUD to open the keyboard bar.
3. Tap the text field in the bar, and **the Tesla's on-screen keyboard appears**.
4. Type your email address and press **"Send"** (or **"Enter"**). It goes straight into the field on the page.
5. Press **"Next"** to continue to the password page.
   > [!NOTE]
   > **If your account has a passkey:**
   > Normal Chrome would show a passkey picker you can't use here, but Tesroid suppresses it automatically. You'll see **"Try another way"** or **"Enter your password"** on the page. Choose it and type your password to finish signing in.
6. Type the password the same way from the keyboard bar and press **"Enter"** to finish. Your login is kept in the persistent volume, so you'll be signed in automatically next time.

---

## Requirements

- **Architecture**: `x86_64` (`amd64`) only
- **OS**:
  - Linux (`Ubuntu 20.04/22.04/24.04`, `Debian 11/12`, etc.) and NAS operating systems (`TrueNAS SCALE`, etc.)
  - Windows 10 / 11 (**Docker Desktop for Windows** with the WSL2 backend enabled. You can start it directly from PowerShell / CMD, and you don't need to install a separate WSL2 Linux distribution)
- **GPU / encoder**:
  - **Intel Quick Sync Video (VAAPI)**: 5th-gen Broadwell and newer use `iHD`; older generations (Haswell, etc.) use `i965` (`i965-va-driver-shaders`). Detected automatically at startup.
  - **AMD Radeon GPU (VAAPI)**: uses `radeonsi` (Ubuntu 24.04 `Mesa 25.2.x` inside the container supports old and new Radeons including RDNA 4). Detected automatically at startup.
  - **Windows (Docker Desktop / WSL2 D3D12 with automatic `libx264` fallback)**: [`docker-compose.windows.yml`](docker-compose.windows.yml) supports the `/dev/dxg` + `/usr/lib/wsl` D3D12 bridge. If Docker Desktop doesn't expose `vgem` (`/dev/dri/renderD*`), or the GPU doesn't support D3D12 VAAPI encoding (for example the WSL UMD limitation on the AMD RX 9070 XT), `ENCODER_MODE=auto` (the default) falls back safely to **`libx264` software encoding**.
  - **Multiple GPUs / no GPU**: on Linux it scans `/dev/dri/renderD*` automatically and prefers Intel / AMD VAAPI nodes over NVIDIA (`0x10de`). With a non-VAAPI GPU or no GPU, `ENCODER_MODE=auto` / `software` runs on `libx264`.
- **Tested GPUs / environments**:
  | GPU / environment | Architecture / method | Driver / backend | Status | Notes |
  | :--- | :--- | :--- | :--- | :--- |
  | **Intel UHD Graphics 630** | Coffee Lake (8th/9th-gen Core) | `iHD` (VAAPI) | Verified | Reference development environment (stable at 1280x720@30/60fps) |
  | **Intel UHD Graphics 600** | Gemini Lake (Celeron, etc.) | `iHD` (VAAPI) | Verified | Low-power iGPU (stable with tuning and the lightweight preset) |
  | **Windows 10/11 + Docker Desktop** (AMD Radeon RX 9070 XT) | D3D12 bridge + automatic fallback | `libx264` (Software) | Verified | The default Docker Desktop VM has no `vgem`, and the RX 9070 XT has the WSL UMD limitation, so `ENCODER_MODE=auto` falls back to `libx264` and runs in real time at 1280x720@30fps (reports for D3D12 on other GPUs are welcome) |
  | **AMD Radeon (Linux)** | RDNA 3/4 etc. (Ubuntu 24.04 Mesa 25.2.x) | `radeonsi` (VAAPI) | Verified | Tested on a real RX 9070 XT: automatic `radeonsi` and render-node detection at startup, H.264 VAAPI encoding (`scale_vaapi` GPU color conversion enabled; VCN handles 1280x720@30 at over 20x real time) |
  | **Older Intel iGPU** | Haswell and earlier | `i965` (VAAPI) | Verified | H.264 hardware encoding confirmed on an Intel HD Graphics 4600 (Core i5-4590). Selected automatically when the `vainfo` probe shows `iHD` isn't supported |
- **Memory**: 2 GB or more recommended
- **Software**: Docker Engine 24.0+ / Docker Compose v2.0+ (Docker Desktop for Windows on Windows)
- **Network**: connecting from the Tesla browser **requires HTTPS (SSL/TLS) with a certificate from a public CA** (see [docs/NETWORK.md](docs/NETWORK.md))
- **Vehicle**: MCU3 (AMD Ryzen cars) recommended. MCU2 (Intel Atom cars) can be sluggish and is experimental (looking for testers and contributors)

### Environments that need care, or aren't supported

For low latency and low resource use, Tesroid prefers hardware-assisted encoding (VAAPI). For environments without it, there's also a `libx264` software fallback via `ENCODER_MODE=auto`:

| Environment | Support | Main reason |
| :--- | :---: | :--- |
| **Windows PC (Docker Desktop / WSL2)** | Supported (with caveats) | [`docker-compose.windows.yml`](docker-compose.windows.yml) starts it directly from PowerShell / CMD (it falls back to `libx264` automatically when `d3d12` VAAPI isn't available). Connections drop easily when the PC sleeps or Windows Update reboots it, so for 24/7 use Linux or a NAS is recommended. |
| **Cheap VPS / cloud VM without a GPU** | Works (not recommended) | `libx264` CPU encoding via `ENCODER_MODE=auto` / `software` works, but a comfortable experience needs 2-4 vCPUs and 2-4 GB RAM or more and heavy CPU use (higher monthly cost), so it's not recommended. |
| **ARM-based NAS, etc. (Raspberry Pi / ARM64 NAS)** | Not supported | It's built only for `x86_64` (`amd64`) and depends on Google Chrome Stable (`amd64`) and `x86_64` container images, so it won't run. |

---

## Quick start (Docker Compose)

### Easy setup (recommended: Docker Compose + Cloudflare Tunnel)

**This is the simplest and recommended way.** The prebuilt base image (`ghcr.io/ranasgenoa/tesroid:latest`) combined with a **Cloudflare Tunnel (`TUNNEL_TOKEN`)** means **no Docker build, no router port forwarding, and no manual SSL certificates**, and you get the HTTPS/WSS exposure the Tesla browser requires (on first start the container downloads Google Chrome automatically).

> [!NOTE]
> The prebuilt image is the original Japanese build. For the English UI, use the local build below instead.

> [!TIP]
> **A step-by-step beginner guide is available**
> It walks through signing up for a free Cloudflare account, buying an inexpensive domain (around \$5 a year and up), creating a `TUNNEL_TOKEN`, and starting Docker Compose:
> **[Quick Start guide (docs/QUICKSTART.md)](docs/QUICKSTART.md)**

- **Option A: copy-and-paste Docker Compose (most recommended)**
  - **Linux / NAS**: get [`docker-compose.prebuilt.yml`](docker-compose.prebuilt.yml), paste your `TUNNEL_TOKEN` into `.env`, and run `docker compose -f docker-compose.prebuilt.yml up -d` (details in [docs/QUICKSTART.md](docs/QUICKSTART.md)).
  - **Windows (Docker Desktop for Windows)**: get [`docker-compose.windows.yml`](docker-compose.windows.yml) and run `docker compose -f docker-compose.windows.yml up -d` from PowerShell / CMD (no separate WSL2 Linux distribution needed; see [docs/QUICKSTART.md](docs/QUICKSTART.md)).
- **Option B: one-shot install script (for x86_64 Linux; WSL2 Linux distributions also work as a secondary option)**
  On Ubuntu / Debian and similar (and, secondarily, inside a WSL2 Linux distribution), it interactively handles checking Docker, setting GPU permissions, detecting multiple GPUs and drivers, generating config files and starting everything (it can also take a pasted `TUNNEL_TOKEN` along the way):
  ```bash
  curl -fsSL https://raw.githubusercontent.com/RanasGenoa/Tesroid/main/scripts/install.sh -o install.sh
  bash install.sh
  ```
  (If you've already cloned the repository, run `bash scripts/install.sh`.)

### Advanced setup (local build, your own reverse proxy, NAS)

For building the image from source, setting up on a NAS such as TrueNAS SCALE, or exposing it with Caddy / Nginx / DuckDNS / a VPS, see these detailed guides:
- **Deployment, local builds, maintenance and troubleshooting**: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) (Japanese)
- **Public exposure and reverse proxies (Caddy / Nginx / VPS)**: [docs/NETWORK.md](docs/NETWORK.md)
- **Unraid + an existing Cloudflare Tunnel (English)**: [DEPLOY-UNRAID.md](DEPLOY-UNRAID.md)

> [!IMPORTANT]
> Under the Google Chrome terms of service, don't redistribute the image you build from this repository's `Dockerfile` (it bundles Google Chrome) to public registries. The published `ghcr.io/ranasgenoa/tesroid:latest` is a base image without Chrome, and downloads the official package on first start in your environment.

<details>
<summary>Minimal local build steps (for developers and customizing)</summary>

```bash
# 1. Clone the repository
git clone https://github.com/RanasGenoa/Tesroid.git
cd Tesroid

# 2. Create the environment file (adjust ports etc. if needed)
cp .env.example .env

# 3. Build the container image locally and start it in the background
docker compose up -d --build

# 4. Check health
curl http://localhost:9001/api/health
```

On your first visit, an **initial setup wizard** appears in the browser. Set an authentication PIN (**4-8 digits, numbers 0-9 only**).

</details>

### Main environment variables (`.env`)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `TESROID_PORT` | `9001` | HTTP / WebSocket port exposed on the host |
| `ENCODER_MODE` | `auto` | Encoder mode (`auto`: prefers NVENC -> VAAPI, falls back to `libx264` automatically / `nvenc` / `vaapi` / `software`) |
| `VAAPI_DEVICE` | *(auto-detected)* | VAAPI render node to use (if unset, scans `/dev/dri/renderD*` and prefers Intel/AMD; can be empty for D3D12 / `software`) |
| `LIBVA_DRIVER_NAME` | *(auto-detected)* | VAAPI driver name (empty or `auto` to detect automatically; to set manually: `iHD` / `i965` / `radeonsi` / `d3d12`) |
| `LOCALE` | `en-US` | Browser UI language and `Accept-Language` |
| `TZ` | `America/New_York` | Time zone |
| `TUNNEL_TOKEN` | *(empty)* | Token for the Cloudflare Tunnel connector (if set, the built-in `cloudflared` starts automatically) |

---

## Public access & connecting the Tesla browser

Because of the Tesla browser's (Chromium) security rules, the `WebCodecs API` only works in a **secure context (HTTPS)**. Plain HTTP and self-signed certificates won't work.

For recommended setups and config templates for each environment, see **[docs/NETWORK.md](docs/NETWORK.md)**:

- **Cloudflare Tunnels (recommended, no port forwarding)**: safe HTTPS/WSS exposure even behind CGNAT or without opening ports on your home router
- **Caddy / Nginx reverse proxy**: your own domain with automatic Let's Encrypt certificates and low-latency settings (`proxy_buffering off`)
- **Cloud VM / VPS**: a firewall (UFW) combined with a reverse proxy

### Testing locally from a PC browser
To test from another PC on your LAN before you set up HTTPS, use the bundled local proxy. It lets you test at `http://localhost:9001`, which counts as a secure context:

```bash
TARGET_HOST=<DOCKER_HOST_IP> npm run proxy
```

---

## Architecture & technical highlights

```text
[ Tesla In-Car Browser (Client) ]
        │  HTTPS / WSS (Port 443 via Reverse Proxy / Cloudflare Tunnel)
        │  - WebCodecs VideoDecoder -> <canvas> zero-copy rendering
        │  - Web Audio API (Opus low-latency playback & A/V sync)
        ▼
[ Docker Host (Linux / VPS / NAS / Windows Docker Desktop) ]
  └── [ Container: tesroid (Ubuntu 24.04 / Single Container) ]
        ├── GPU Passthrough : /dev/dri (Intel iHD/i965, AMD radeonsi) or /dev/dxg (Windows D3D12)
        ├── Virtual Display : Xvfb (:99) + Openbox (undecorated window)
        ├── Virtual Audio   : PulseAudio (unix:/tmp/pulse-socket, virtual_sink)
        ├── Cloud Browser   : Google Chrome Stable (CDP Page Script Injection)
        ├── Media Encoder   : FFmpeg (x11grab -> h264_vaapi / libx264 fallback + libopus)
        └── Streaming Server: Node.js Fastify (Multiplexed WS + CDP Touch Bridge)
```

<details>
<summary>Implementation details (WebCodecs / VAAPI / CDP touch / power saving, etc.)</summary>

1. **No blackout when the car is in D (Canvas2D + WebCodecs)**
   - The Tesla OS forcibly stops every `<video>` element in the browser when you shift into D or R.
   - Tesroid never uses a `<video>` tag. It decodes the H.264 stream received over a single WebSocket with the **WebCodecs API (`VideoDecoder`)** and draws it straight onto an **HTML5 `<canvas>`** (the server pre-packs AVCC so the client has minimal memory pressure and GC).
2. **FFmpeg VAAPI hardware encoding with automatic `libx264` fallback**
   - **Video decoding and rendering**: Google Chrome in the container is pinned to software rendering and decoding with `--disable-gpu`, which avoids repeated GPU-process crash cascades on the Xvfb virtual screen. Hardware acceleration is applied on the encoding side, to the output stream FFmpeg produces.
   - **Video and audio encoding**: FFmpeg captures the X11 virtual screen directly and streams in real time with `h264_vaapi` (zero latency) + `libopus` (20 ms low-latency frames). Where hardware encoding (VAAPI / NVENC) isn't available, `ENCODER_MODE=auto` falls back automatically to `libx264` (default `-preset veryfast -tune zerolatency`).
3. **Native CDP capacitive touch and momentum scrolling**
   - Multi-touch events are injected straight into the Blink engine with the Chrome DevTools Protocol (`Input.dispatchTouchEvent`), giving smooth momentum scrolling and accurate taps.
4. **In-car software keyboard support and WebAuthn suppression**
   - For the Tesla browser, which won't open the OS keyboard on `<canvas>` touches, text is injected over CDP (`Input.insertText`) from a DOM `<input>` in the HUD.
   - The Chrome native dialog that would block sign-in for Google accounts with passkeys is also suppressed automatically, so it falls back safely to password entry.
5. **Power-saving auto sleep and instant resume (`SIGSTOP` / `SIGCONT`)**
   - After the client disconnects and a set time passes, the Chrome process tree is frozen with `SIGSTOP`, dropping CPU/GPU use to 0%. On reconnect it resumes with `SIGCONT` in milliseconds.
6. **Full-screen PIN authentication and automatic lockout**
   - To stop brute-force attacks when exposed to the internet, **the server process stops immediately (`exit 1`) after 10 wrong PINs in a row**.
7. **Persistent browser profile (`/data/chrome-profile`)**
   - `/data/chrome-profile` is persisted as a Docker volume, so your login state and cookies survive container restarts (for the reset procedure and the upgrade notes from V0.X, see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)).

For the detailed spec, see [docs/OPTIMIZATION_KNOWLEDGE.md](docs/OPTIMIZATION_KNOWLEDGE.md).

</details>

> [!NOTE]
> **Upgrading from V0.8.0 (V0.X) to V2:**
> V2 changes the structure of the settings file (`settings.json`) and the browser profile (`chrome-profile`). If you update to V2 with old data in place, a reset confirmation screen appears at startup. Approve it with your old PIN and the incompatible data is deleted safely, the container restarts, and you set things up again from the onboarding guide (details in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)).

---

## Development and test commands

```bash
# Install dependencies (all npm workspaces at once)
npm install

# Lint, format and strict type check (Biome + tsc)
npm run check

# Run unit, integration and guardrail tests (Vitest)
npm test

# Verify the frontend and backend build
npm run build

# Build and start the local container
docker compose up -d --build
```

---

## Documentation

- **[DEPLOY-UNRAID.md](DEPLOY-UNRAID.md)**: Unraid + existing Cloudflare Tunnel setup (English)
- **[docs/QUICKSTART.md](docs/QUICKSTART.md)**: Quick Start guide (Cloudflare sign-up, buying a domain, starting Docker Compose with `TUNNEL_TOKEN`)
- **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**: Advanced deployment, operations and maintenance (local builds / NAS / clearing a lockout / VAAPI diagnostics) (Japanese)
- **[docs/NETWORK.md](docs/NETWORK.md)**: Detailed public-access and networking guide (Cloudflare Tunnel details / Caddy / Nginx / VPS)
- **[CONTRIBUTING.md](CONTRIBUTING.md)**: Contributing, branching and versioning guide (Japanese)
- **[docs/OPTIMIZATION_KNOWLEDGE.md](docs/OPTIMIZATION_KNOWLEDGE.md)**: Rendering optimization, hysteresis control and CDP native touch specification (Japanese)
- **[AGENTS.md](AGENTS.md)**: Design guide for developers, contributors and AI agents (Japanese)
- **[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)**: Third-party license notices and redistribution notes

---

## License & disclaimer

The source code of this project is released under the **[MIT License](LICENSE)**. For the licenses of third-party libraries and external packages downloaded at build time, see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

- **Trademark disclaimer**: "Tesla" is a registered trademark of Tesla, Inc. "Google Chrome" and "YouTube" are trademarks of Google LLC. This is an independent open-source project and is not affiliated with, endorsed by, or connected to Tesla, Inc. or Google LLC in any way.
- **Safe driving warning**: Looking at or touching the screen while driving is extremely dangerous and is prohibited by traffic laws in many countries. Only passengers should use or watch the screen while the car is moving; drivers must always stay focused on driving safely. The developers accept no responsibility for any damage or accident arising from the use of this software.
