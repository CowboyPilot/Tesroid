# Quick Start Guide (Docker Compose + Cloudflare Tunnel)

This guide gets Tesroid running on a Linux server or a Windows PC (Docker Desktop for Windows) and reachable over HTTPS from your Tesla's browser, with **no image build and no router port forwarding**.

> [!TIP]
> If you'd rather use your own reverse proxy (Caddy / Nginx), DuckDNS, a NAS (TrueNAS SCALE, etc.), or build from source, see [docs/DEPLOYMENT.md](DEPLOYMENT.md) and [docs/NETWORK.md](NETWORK.md). For Unraid with an existing Cloudflare Tunnel, see [DEPLOY-UNRAID.md](../DEPLOY-UNRAID.md).

> [!IMPORTANT]
> The prebuilt image used below (`ghcr.io/ranasgenoa/tesroid:latest`) is the original **Japanese** build. For the English UI in this fork, build from source (`docker compose up -d --build` from the repo root) instead of using the `*.prebuilt.yml` file. Everything else in this guide (the Cloudflare steps, `.env`, health checks) works the same.

---

## 0. What you need first

1. **A server PC (Linux / mini PC or Windows PC, `x86_64` only)**
   - **On Linux**: an `x86_64` machine with Intel graphics (`iHD` for 5th-gen Broadwell and newer, `i965` for older) or an AMD Radeon (`radeonsi`). ARM boards such as the Raspberry Pi aren't supported. With no GPU it still works using `libx264` software encoding (`ENCODER_MODE=auto`), but 2-4 vCPUs are recommended for smooth playback.
   - **On Windows (first choice: Docker Desktop for Windows)**: Windows 10 / 11 (`x86_64`) with **Docker Desktop for Windows** (WSL2 backend enabled, default settings). You don't need to install a separate WSL2 Linux distribution. It starts using the `/dev/dxg` + `/usr/lib/wsl` D3D12 bridge, and falls back to `libx264` automatically on GPUs that don't support `d3d12` VAAPI encoding.
   - 2 GB of RAM or more recommended
   - Docker Engine 24.0+ / Docker Compose v2.0+ (install these beforehand, on Linux or Windows)
2. **A Cloudflare account (free) and your own domain**
   - Free dynamic DNS names such as DuckDNS can't be used with Cloudflare Tunnel, so you need a domain of your own (you can buy one on Cloudflare from about \$4-\$5 a year).
   - Have a payment method (credit card, etc.) ready for the domain purchase.

---

## Step 1: Check the server's GPU and Docker setup

- **On Windows (Docker Desktop for Windows / PowerShell)**:
  - Make sure Docker Desktop is running and the WSL2 backend (the default) is enabled. Check in PowerShell (you don't need `/dev/dri` or `usermod`):
    ```powershell
    docker info
    ```
- **On Linux**:
  - Make sure the GPU device (`/dev/dri`) is detected and your user has the needed permissions:
    ```bash
    # 1. Check for the GPU device (seeing card0, renderD128, etc. is good)
    ls -la /dev/dri

    # 2. Give your user access to Docker and the GPU (if not already set)
    sudo usermod -aG render,video,docker "$USER"
    # Note: log out and back in for this to take effect
    ```

---

## Step 2: Create a free Cloudflare account

1. Go to the [Cloudflare dashboard](https://dash.cloudflare.com/), create a free account and sign in.

---

## Step 3: Buy a domain (Cloudflare Registrar)

You can use a domain bought elsewhere, but **buying directly on Cloudflare is easiest because the domain and tunnel are linked automatically**.

1. In the Cloudflare dashboard's left menu, open **Domain Registration** -> **Register Domains**.
2. Type the name you want (letters and numbers) into the search box. For each ending (`.com`, `.stream`, etc.) you'll see a **first-year price** and a **renewal price**.

   > [!IMPORTANT]
   > **Check the renewal price before you buy.**
   > - Some domains are cheap for the first year but cost much more to renew (for example `.fun`, `.online` and `.site` can renew for \$25-\$30 or more).
   > - To keep costs down, pick one with a low renewal price (prices change over time):
   >   - **Typically cheapest**: `.bid` / `.date` / `.download` / `.loan` / `.men` / `.party` / `.stream` / `.trade` / `.win` (about \$4 for the first year, about \$5 to renew)
   >   - **`.top`**: around \$5 (some names can't be registered)

3. **Add** the domain you want to the cart and go to checkout.
4. If a contact details form appears (only if your account doesn't have them yet), fill it in:
   - **First and last name**
   - **Phone number**: select your country code
   - **Country, state/region, city, address, postal code** (your registration details are protected by privacy settings)
5. Complete the payment. When registration finishes, the domain's status shows **Active**.

---

## Step 4: Create a tunnel and get your `TUNNEL_TOKEN`

1. Open the [Cloudflare Zero Trust dashboard](https://one.dash.cloudflare.com/).
   - The first time, enter any team name (letters and numbers), then choose the **Free plan (\$0)** on the plan page to finish setup (even at \$0 you may be asked to confirm a payment method).
2. In the left menu, click **Networks** -> **Tunnels** -> **Create a tunnel**.
3. Give the tunnel any name (for example `tesroid`) and create it.
   - If asked for a connector type, choose **Cloudflared**.
4. Right after creation, the **Install connector** page appears. In the command shown (for example `cloudflared service install eyJh...`), copy **only the long string starting with `eyJh...`**. That is your **`TUNNEL_TOKEN`**.

   > [!CAUTION]
   > - Copy **only the token string beginning with `eyJh...`**, not the whole command.
   > - **Keep your `TUNNEL_TOKEN` private.** Don't put it on GitHub or in screenshots.
   > - If you forget to copy it, you can show it again any time: open the tunnel under **Networks** -> **Tunnels** and view the connector install instructions.

---

## Step 5: Set the public URL

Next, set the URL you'll use to reach Tesroid (you can also change it later on the tunnel's detail page).

1. Open the **Public Hostname** (or **Published application routes**) add screen.
2. Fill it in like this and save:
   - **Subdomain**: any name such as `tesroid` (for example `https://tesroid.example.stream`). Leave it **empty** if you want to use the bare domain (for example `https://example.stream`).
   - **Domain**: choose the domain you bought in Step 3 (for example `example.stream`)
   - **Service Type**: **`HTTP`**
   - **URL**: **`localhost:8080`** (or `http://localhost:8080`)
     > [!NOTE]
     > Because the service type is HTTP, you don't need any extra TLS verification settings (such as `No TLS Verify`).
3. After you save, you'll see a message that the route was added, and the public address is set.
4. (To be safe) In the Cloudflare dashboard's **Network** settings, confirm **WebSockets** is on (it's on by default).

> [!NOTE]
> Tesroid isn't running yet, so the tunnel list will show the status **Inactive**. That's expected. It changes to **Healthy** after you start the container in Step 6.

---

## Step 6: Start Tesroid with Docker Compose

### Option A-1: Windows (Docker Desktop / PowerShell, first choice)

On Windows, skip building a WSL2 Linux distribution and start [`docker-compose.windows.yml`](../docker-compose.windows.yml) directly from PowerShell (or CMD).

> [!NOTE]
> - In Windows PowerShell 5.1, `curl` is an alias for `Invoke-WebRequest`, so always use **`curl.exe`**.
> - Docker Desktop's default VM may not expose `/dev/dri` (`vgem`), and some GPUs have WSL D3D12 UMD limitations (for example the AMD Radeon RX 9070 XT) that make `d3d12` VAAPI encoding unavailable. In those cases `ENCODER_MODE=auto` switches to **`libx264` software encoding** automatically and everything still works.

1. In PowerShell, create a working folder and download [`docker-compose.windows.yml`](../docker-compose.windows.yml):
   ```powershell
   mkdir tesroid
   cd tesroid
   curl.exe -fsSL https://raw.githubusercontent.com/RanasGenoa/Tesroid/main/docker-compose.windows.yml -o docker-compose.windows.yml
   ```
2. In the same folder, create a `.env` file and paste the **`TUNNEL_TOKEN`** you copied in Step 4 (this uses `Set-Content -Encoding Ascii` so the file is ASCII without a BOM):
   ```powershell
   @"
   TESROID_PORT=9001
   ENCODER_MODE=auto
   LIBVA_DRIVER_NAME=d3d12
   TUNNEL_TOKEN=eyJh...paste the token you copied here
   "@ | Set-Content -Encoding Ascii .env
   ```
3. Start the container:
   ```powershell
   docker compose -f docker-compose.windows.yml up -d
   ```
4. Check the logs and run mode (the first start downloads Google Chrome automatically, which takes anywhere from a few dozen seconds to 1-2 minutes):
   ```powershell
   docker compose -f docker-compose.windows.yml logs -f
   curl.exe -s http://127.0.0.1:9001/api/health
   ```
   When `/api/health` returns `{"ok":true,...}`, it's up (`encoder.backend` tells you whether `vaapi` or `software` is running).

### Option A-2: Linux / NAS (using `docker-compose.prebuilt.yml`)

1. On the server, create a working folder and download [`docker-compose.prebuilt.yml`](../docker-compose.prebuilt.yml):
   ```bash
   mkdir -p ~/tesroid && cd ~/tesroid
   curl -fsSL https://raw.githubusercontent.com/RanasGenoa/Tesroid/main/docker-compose.prebuilt.yml -o docker-compose.prebuilt.yml
   ```
2. In the same folder, create a `.env` file and paste the **`TUNNEL_TOKEN`** you copied in Step 4:
   ```bash
   cat <<'EOF' > .env
   TESROID_PORT=9001
   ENCODER_MODE=auto
   TUNNEL_TOKEN=eyJh...paste the token you copied here
   EOF
   chmod 600 .env
   ```
   > [!TIP]
   > Leave `LIBVA_DRIVER_NAME` and `VAAPI_DEVICE` unset and they're detected automatically when the container starts (Intel Broadwell and newer: `iHD`, older Intel: `i965`, AMD Radeon: `radeonsi`; NVIDIA-only systems and the like fall back to `libx264`). Add something like `LIBVA_DRIVER_NAME=radeonsi` to `.env` only if you want to pin it manually.
3. Start the container:
   ```bash
   docker compose -f docker-compose.prebuilt.yml up -d
   ```
4. Check the logs and health (the first start downloads Google Chrome automatically, which takes anywhere from a few dozen seconds to 1-2 minutes):
   ```bash
   docker compose -f docker-compose.prebuilt.yml logs -f
   curl -s http://127.0.0.1:9001/api/health
   ```
   When `/api/health` returns `{"ok":true,...}`, it's up.

### Option B: the one-shot install script (Linux, or a WSL2 distribution as a secondary option)

On a Linux machine with Docker already installed (Ubuntu / Debian, etc.), or secondarily inside a WSL2 Linux distribution, if you want GPU detection and config file generation done interactively, run the following and paste your `TUNNEL_TOKEN` at the prompt. (On Windows, the first choice is still **Option A-1: PowerShell + `docker-compose.windows.yml`** above.)

```bash
curl -fsSL https://raw.githubusercontent.com/RanasGenoa/Tesroid/main/scripts/install.sh -o install.sh
bash install.sh
```

---

## Step 7: Set your PIN and connect from the Tesla browser

1. In Cloudflare Zero Trust under **Tunnels**, confirm the tunnel status is **Healthy**.
2. Open the URL you set in Step 5 (for example `https://example.stream` or `https://tesroid.example.stream`) in a browser.
3. The first-run screens appear (onboarding guide Step 1, then initial setup Step 2). Set a **PIN of 4-8 digits (numbers 0-9 only)**, your time zone, the server load preset, and the client load profile (Standard for MCU3, Lightweight for MCU2).
4. Open the same URL in the Tesla browser and enter your PIN. You can connect **as primary** (takes control), **as secondary** (a second screen), or **in rear-seat standby mode**. For using the car display alone, "Connect as primary" is fine.

---

## Updating (when a new version comes out)

Running the following updates you to the latest image while keeping your login and PIN, when going between V2 versions:

> [!NOTE]
> **If you're updating from V0.8.0 (V0.X) to V2:**
> Because the saved-data structure changed, the first visit after updating shows an "Old V0.X data found" screen automatically. Approve the reset with your old PIN, the container restarts by itself, and you can set everything up again from the onboarding guide (see [docs/DEPLOYMENT.md](DEPLOYMENT.md)).

```bash
# Windows (PowerShell, if you use docker-compose.windows.yml)
cd tesroid
docker compose -f docker-compose.windows.yml pull
docker compose -f docker-compose.windows.yml up -d

# Linux (if you use docker-compose.prebuilt.yml)
cd ~/tesroid
docker compose -f docker-compose.prebuilt.yml pull
docker compose -f docker-compose.prebuilt.yml up -d

# If you use the docker-compose.yml generated by scripts/install.sh
cd ~/tesroid
docker compose pull
docker compose up -d
```

---

## Related docs

- **Local builds, NAS use, clearing a PIN lockout, VAAPI diagnostics**: [docs/DEPLOYMENT.md](DEPLOYMENT.md)
- **Other ways to publish it (Caddy / Nginx / DuckDNS / VPS)**: [docs/NETWORK.md](NETWORK.md)
