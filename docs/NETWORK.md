# Public Access & Networking Guide (Advanced Reference)

This guide covers network design and reverse proxy setup for running Tesroid on a home server (on-premises) or a cloud VM (VPS), so that **your Tesla's browser can reach it securely and with very low latency**.

> [!TIP]
> **If this is your first time (easy setup):**
> For a beginner-friendly walk-through of signing up for Cloudflare, buying an inexpensive domain, creating a Tunnel and starting `docker-compose.prebuilt.yml`, see the **[Quick Start guide (docs/QUICKSTART.md)](QUICKSTART.md)**. For Unraid with an existing tunnel, see [DEPLOY-UNRAID.md](../DEPLOY-UNRAID.md).

---

## 1. Network requirements for the Tesla browser (must read)

For the Tesla browser (Chromium-based) to stream video and take touch input from Tesroid, you need to meet the following **four technical requirements**.

```
[ Tesla in-car browser ]
        │
        │ 🔐 HTTPS / WSS (port 443 / valid public SSL certificate)
        ▼
[ Reverse proxy / tunnel ]  <-- Let's Encrypt / Cloudflare Edge (SSL termination)
        │
        │ 🚀 HTTP / WS (port 9001 / buffering OFF / long timeouts)
        ▼
[ Tesroid container (port 8080) ]
```

1. **HTTPS (SSL/TLS) everywhere (required)**:
   - The Tesla browser **only enables the WebCodecs API (`VideoDecoder`) in a secure context (HTTPS)**. Over plain HTTP the streaming screen never initializes and stays black.
2. **A valid certificate from a public CA (required)**:
   - You need a valid certificate signed by a public authority such as Let's Encrypt, ZeroSSL or Cloudflare Edge.
   - **Self-signed certificates don't work**: the Tesla browser blocks clicking through the warning, or rejects the WebSocket connection immediately.
3. **One port and one domain (recommended)**:
   - Serve the web page (HTTPS:443) and the streaming WebSocket (WSS:443) from the same domain and port (443).
4. **Prevent WebSocket timeouts and turn off buffering (essential for low latency)**:
   - Always turn **OFF** buffering on the reverse proxy (`proxy_buffering`). With buffering on, H.264 frames pile up in the proxy and cause severe lag and stutter.
   - Set the connection timeouts (read/send) very long (24 hours or more) so the connection isn't cut unexpectedly while driving.

---

## 2. Network patterns (by environment)

Pick the best of **Patterns A-C** below for your situation.

| Pattern | Environment | Router port forwarding | Difficulty | Notes |
| :--- | :--- | :---: | :---: | :--- |
| **Pattern A: Cloudflare Tunnels** | Home server / on-prem | **Not needed** | ★☆☆ (easy) | **Most recommended.** No IP exposed; works behind CGNAT or double NAT |
| **Pattern B: Caddy / Nginx (on-prem)** | Home server (static IP / DDNS) | **Needed (80/443)** | ★★☆ (moderate) | Runs directly on your own domain; fast; full local control |
| **Pattern C: Cloud VM / VPS** | Cloud (DigitalOcean, Linode, AWS, etc.) | **Not needed (cloud-side settings)** | ★★☆ (moderate) | For people who can't host at home; stable connection |

---

### Pattern A: Cloudflare Tunnels (no port forwarding, most recommended)

Some home internet connections (fiber with shared building lines, CGNAT, IPv6-only or MAP-E setups, and so on) don't get a public IPv4 address, so you can't forward ports.
**Cloudflare Tunnel** lets you publish `https://tesroid.your-domain.com` safely without opening any ports on your home router.

`ghcr.io/ranasgenoa/tesroid:latest` bundles `cloudflared`, so **just setting `TUNNEL_TOKEN` connects it automatically, all in one container**.

```text
[ Tesla Browser ] ──HTTPS/WSS──> [ Cloudflare Edge ] ══encrypted tunnel══> [ Tesroid container (built-in cloudflared -> localhost:8080) ]
```

#### Setup (single container with the bundled connector)

> [!TIP]
> A beginner-friendly, step-by-step walk-through of **creating a Cloudflare account, buying a domain, creating the tunnel and starting Docker Compose** is in the **[Quick Start guide (docs/QUICKSTART.md)](QUICKSTART.md)**.

> [!IMPORTANT]
> **Free DDNS (DuckDNS, etc.): limits, and where to point the route**
> - **Free DDNS subdomains such as DuckDNS (`*.duckdns.org`) can't be used with Cloudflare Tunnel, because you can't delegate their name servers (NS) to Cloudflare.** Use your own domain (you can get one from Cloudflare Registrar from about \$4-\$5 a year).
> - **If you want to keep using a DuckDNS name you already have**, choose [**Pattern B (Caddy / Nginx + forwarding 80/443 on your router)**](#pattern-b-home-server--reverse-proxy-caddy--nginx).
> - **Where to point the Public Hostname (route)**: in the single-container setup, `cloudflared` and Tesroid run in the same container, so set the Service Type to **`HTTP`** and the URL to **`localhost:8080`** (or `http://localhost:8080`). Also confirm that **WebSockets** is on in the Cloudflare dashboard's **Network** settings (on by default).
> - If you just want to try the HTTPS connection before buying a domain, use **Quick Tunnels** below.

1. Get a domain in the Cloudflare dashboard (buy one or move one over), then create a tunnel in the [Zero Trust dashboard](https://one.dash.cloudflare.com/) under **Networks** -> **Tunnels** -> **Create a tunnel**.
2. Copy **only the token string starting with `eyJh...`** from the connector install page and set it as `TUNNEL_TOKEN` in `.env`. (It's a secret: protect `.env` with `chmod 600`, and keep it out of repositories and screenshots.)
3. In the tunnel's **Public Hostname (route)**, set your public domain (leave the subdomain empty for the root domain) and set the Service to `HTTP` / `localhost:8080`.
4. Start it with `docker compose -f docker-compose.prebuilt.yml up -d`. The built-in `cloudflared` connects, and the tunnel's status changes from Inactive to **Healthy**. See [docs/QUICKSTART.md](QUICKSTART.md) for details.

#### (Extra) Try it before buying a domain: Quick Tunnels (`trycloudflare.com`)

If you want to check the HTTPS / WSS connection and streaming from the Tesla browser before you own a domain, **Cloudflare Quick Tunnels** (`*.trycloudflare.com`) give you a temporary setup with no account or domain.

With the Tesroid container running, run this command and the console prints a temporary HTTPS URL (`https://xxxx-xxxx.trycloudflare.com`):

```bash
docker compose exec tesroid cloudflared tunnel --no-autoupdate --url http://localhost:8080
```

> [!NOTE]
> A Quick Tunnel's URL changes every time you stop the command (`Ctrl+C`) or restart it, and there's no uptime guarantee, so it's **for temporary testing only**. For everyday use, use the `TUNNEL_TOKEN` setup with your own domain above, or Pattern B.

<details>
<summary>(Reference) Running cloudflared in a separate container (to keep it apart from a locally built image, etc.)</summary>

To run `cloudflared` as a sidecar separate from the Tesroid container, add the following to `docker-compose.yml`.
For the Public Hostname **URL**, **`http://tesroid:8080` on the same Docker Compose network is the first choice** (if you use `http://host.docker.internal:9001` instead, Docker on Linux may need `extra_hosts: ["host.docker.internal:host-gateway"]` on the `cloudflared` service).

```yaml
services:
  tesroid:
    # (your existing tesroid service definition)
    ports:
      - "127.0.0.1:9001:8080" # only allow access from localhost

  cloudflared:
    image: cloudflare/cloudflared:latest
    container_name: cloudflared-tunnel
    restart: unless-stopped
    command: tunnel --no-autoupdate run
    environment:
      - TUNNEL_TOKEN=eyJh... # the token from the Cloudflare dashboard
    # only enable this if you use host.docker.internal:
    # extra_hosts:
    #   - "host.docker.internal:host-gateway"
```

</details>

---

### Pattern B: Home server + reverse proxy (Caddy / Nginx)

Use this if your home connection has a public IP and your router can forward ports 80 / 443.

#### 1. Forward the ports on your router
- Open your router's admin page and forward external ports `80` and `443` to the local IP (for example `<SERVER_LOCAL_IP>`) of the server running Tesroid or the reverse proxy.

#### 2. Automatic SSL with Caddy (very easy, recommended)
Caddy fully automates getting and renewing Let's Encrypt / ZeroSSL certificates. The config is only a few lines.

`Caddyfile`:
```caddy
tesroid.your-domain.com {
    # Gets and applies a Let's Encrypt HTTPS certificate automatically

    reverse_proxy 127.0.0.1:9001 {
        # Caddy handles the WebSocket upgrade automatically
        flush_interval -1
    }
}
```

#### 3. Setup with Nginx
If you already have an Nginx server, add this snippet to `/etc/nginx/conf.d/tesroid.conf`.

```nginx
# Mapping for WebSocket connections
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

server {
    listen 80;
    server_name tesroid.your-domain.com;
    # Redirect HTTP to HTTPS
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name tesroid.your-domain.com;

    # SSL certificate paths (certbot / Let's Encrypt, etc.)
    ssl_certificate     /etc/letsencrypt/live/tesroid.your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/tesroid.your-domain.com/privkey.pem;

    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    location / {
        proxy_pass http://127.0.0.1:9001;
        proxy_http_version 1.1;

        # Required for WebSocket connections
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_set_header Host $host;

        # Pass the real client IP through
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # =========================================================
        # ⚠️ Required for ultra-low-latency streaming (very important)
        # =========================================================
        proxy_buffering off;             # fully disable proxy buffering
        proxy_request_buffering off;
        proxy_read_timeout 86400s;       # 24 hours, so connections aren't cut
        proxy_send_timeout 86400s;
    }
}
```

---

### Pattern C: Cloud VM / VPS (DigitalOcean, Linode, AWS, etc.)

Use this when running on a Linux instance (VPS) in the cloud.

#### 1. Cloud-side firewall (security group / UFW)
Don't expose the Tesroid container's port (`9001`) to the internet directly. **Open only ports `80` and `443`.**

```bash
# With Ubuntu UFW
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP (for Let's Encrypt validation)
sudo ufw allow 443/tcp   # HTTPS (Tesroid WebUI / WSS)
sudo ufw enable
```

#### 2. Set the domain's A record
At your registrar or Cloudflare, add an A record pointing the domain to the VPS's public IP address.
```
tesroid.your-domain.com.  IN  A  <VPS_GLOBAL_IP>
```

#### 3. Start Caddy or Nginx
Start Caddy or Nginx the same way as in Pattern B and you immediately have an HTTPS setup.

---

## 3. A note on VPNs (Tailscale, etc.)

People sometimes ask for a fully private network with Tailscale or WireGuard, but **the Tesla browser can't connect to a VPN by itself** (you can't install apps on the Tesla OS).

If you really want traffic to go over a private VPN, you'd need an in-car router setup like this:
```
[ Tesla in-car display ]
        │ (Wi-Fi)
        ▼
[ In-car portable router (GL.iNet, etc.) ] <-- runs a Tailscale / WireGuard client all the time
        │ (cellular / phone tethering)
        ▼
[ Home / cloud server (Tailscale subnet router) ]
        ▼
[ Tesroid container ]
```
Even with that setup, the Tesla browser requires a secure context, so reaching a local IP (`http://<SERVER_LOCAL_IP>`) directly won't enable WebCodecs.
You'd need to use Tailscale's **MagicDNS + HTTPS (`*.ts.net`)** to get a domain with a valid SSL certificate.

---

## 4. Connectivity and function checklist

Once it's set up, check the following in order from a PC or phone before you try from the car.

- [ ] **1. HTTPS access**:
  When you open `https://tesroid.your-domain.com/` in a browser, does the address bar show a padlock (valid SSL certificate)?
- [ ] **2. Initial setup wizard (set a PIN)**:
  On the first visit, does the PIN setup screen (4-8 digits) appear, and can you register one without errors?
- [ ] **3. WebSocket (WSS) connection**:
  In the browser's DevTools (F12) -> "Network" tab -> "WS" filter, does the WebSocket connection stay open with `101 Switching Protocols`?
- [ ] **4. Video and audio streaming**:
  After entering the PIN, does the X11 virtual screen (Google Chrome) show up smoothly on the `<canvas>`, and does audio from YouTube and so on play?
- [ ] **5. Test in the Tesla browser**:
  Open the URL in the Tesla's browser and confirm video plays and does not stop when you shift into gear and drive off (D range).
