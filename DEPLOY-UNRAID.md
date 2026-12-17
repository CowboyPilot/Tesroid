# Running Tesroid on Unraid behind a Cloudflare Tunnel

This fork has an English UI and US defaults (`en-US`, `America/New_York`).
Set `TZ` and `LOCALE` in `.env` to change them.

## 1. Check the Intel iGPU on the host

Tesroid encodes video with VAAPI, which needs `/dev/dri` on the Docker host.

```bash
ls /dev/dri          # expect card0 and renderD128
```

If it's missing on Unraid, install the **Intel GPU TOP** plugin from Community Apps,
or add `modprobe i915` to `/boot/config/go` and reboot. Intel Broadwell and newer
use the `iHD` driver, which is auto-detected at startup. With no usable GPU,
Tesroid falls back to software encoding (`libx264`), which is much heavier on the CPU.

## 2. Build and run

Copy this repo to the server (for example under `/mnt/user/appdata/`), then:

```bash
cp .env.example .env
# Leave TUNNEL_TOKEN empty if you already run your own tunnel.
docker compose build
docker compose up -d
docker compose logs -f tesroid   # look for the detected encoder: vaapi
```

The UI is then at `http://<server-ip>:9001` on your LAN (host port 9001 maps to
the container's 8080). The Tesla browser usually can't reach LAN addresses, so continue
to step 3.

## 3. Add a route in your existing tunnel

Zero Trust dashboard -> Networks -> Tunnels -> your tunnel -> Routes -> Add route -> Published application:

| Field | Value |
| --- | --- |
| Hostname | `tesroid.example.com` |
| Service | `http://<server-ip>:9001` |

WebSockets are on by default in Cloudflare, and Tesroid needs them.

## 4. Put Cloudflare Access in front (recommended)

Access -> Applications -> Add -> Self-hosted:

- Destination: `tesroid.example.com`
- Policy: allow only your own email addresses
- Login method: Google (plus One-time PIN as a fallback)

Tesroid still asks for its own PIN afterwards, which gives you a second lock.
It also locks itself after 10 wrong PINs.

## 5. First run in the car

1. Open `https://tesroid.example.com`, sign in, then run the setup wizard and choose a PIN.
2. Server preset: pick a **GPU** option if the iGPU is detected. Client profile: **Standard** on MCU3 (Ryzen) cars, **Lightweight** on MCU2 (Atom) cars.
3. To type, use the keyboard button in the top bar. Tapping the video won't open the car's keyboard.

## Notes

- Passengers only. Don't watch video while driving.
- Updating: pull new source, `docker compose build`, `docker compose up -d`.
- To clear a PIN lockout, delete `lockout.json` in the `tesroid-data` volume and restart the container.
