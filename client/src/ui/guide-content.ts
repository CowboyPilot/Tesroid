import { el } from "./dom.js";
import { ICONS, svgSpan } from "./icons.js";

// Spec: docs/specs/01-auth-security.md#2.3 & docs/specs/07-ui-hud-settings.md#2.4
export function buildOnboardingGuideElement(doc: Document): HTMLElement {
  const root = el(doc, "div", {
    className: "onboarding-guide",
    attrs: { "data-testid": "onboarding-guide" },
  });

  root.appendChild(
    el(doc, "div", { className: "onboarding-hero" }, [
      el(doc, "h2", { text: "Welcome to Tesroid" }),
      el(doc, "p", {
        text: "A cloud browser built for the Tesla touchscreen. Everything works by touch, and direct WebCodecs rendering keeps video smooth and sharp.",
      }),
    ]),
  );

  root.appendChild(
    el(doc, "div", { className: "onboarding-callout onboarding-callout--ssl" }, [
      svgSpan(doc, ICONS.lock),
      el(doc, "div", {}, [
        el(doc, "strong", { text: "You need HTTPS with a real certificate" }),
        el(doc, "span", {
          text: "The Tesla browser only runs WebCodecs over valid HTTPS, so reach this server through Cloudflare Tunnel or a reverse proxy.",
        }),
      ]),
    ]),
  );

  const featureSection = el(doc, "div", {}, [
    el(doc, "div", { className: "onboarding-section-title", text: "Key features" }),
  ]);
  const featureGrid = el(doc, "div", { className: "onboarding-feature-grid" }, [
    featureCard(
      doc,
      ICONS.zap,
      "Direct WebCodecs rendering",
      "H.264 video and Opus audio are decoded right in the car for smooth, low-latency playback.",
    ),
    featureCard(
      doc,
      ICONS.globe,
      "Remembers your setup",
      "Logins, favorites and quality settings are kept safely on your server.",
    ),
    featureCard(
      doc,
      ICONS.power,
      "Auto sleep",
      "Chrome and the encoder pause when nobody is watching or when you tap Stop, so your server stays idle.",
    ),
    featureCard(
      doc,
      ICONS.lock,
      "PIN login & lockout",
      "Sign in with a 4-8 digit PIN. After 10 wrong tries in a row, the server locks itself.",
    ),
  ]);
  featureSection.appendChild(featureGrid);
  root.appendChild(featureSection);

  root.appendChild(
    el(doc, "div", { className: "onboarding-callout onboarding-callout--kbd" }, [
      svgSpan(doc, ICONS.keyboard),
      el(doc, "div", {}, [
        el(doc, "strong", { text: "Touch & keyboard input" }),
        el(doc, "span", {
          text: "Tap and scroll right on the screen. For typing, use the keyboard button in the top bar to bring up the car's keyboard (it also has Enter, Backspace and Tab).",
        }),
      ]),
    ]),
  );

  const hudSection = el(doc, "div", {}, [
    el(doc, "div", { className: "onboarding-section-title", text: "What the top bar does" }),
    el(doc, "div", { className: "onboarding-hud-list" }, [
      hudRow(
        doc,
        ICONS.power,
        "Stop / Power",
        "Opens the power menu: stop, restart or disconnect.",
      ),
      hudRow(
        doc,
        ICONS.signal,
        "Signal / LIVE sync",
        "Shows signal strength, ping and LIVE status. Tap LIVE to jump back to the latest picture and sound.",
      ),
      hudRow(
        doc,
        ICONS.zap,
        "FPS / Bitrate",
        "Tap to cycle through 24 / 30 / 60 FPS and 0.25M-2.0M video quality.",
      ),
      hudRow(
        doc,
        ICONS.star,
        "Navigation / Favorites",
        "Back, Home and your Favorites. A YouTube search bar also shows up when you're on YouTube.",
      ),
      hudRow(
        doc,
        ICONS.settings,
        "Settings / Quality stats",
        "Edit favorites, change zoom and buffering, and check encoder and quality stats.",
      ),
    ]),
  ]);
  root.appendChild(hudSection);

  root.appendChild(
    el(doc, "div", { className: "onboarding-callout onboarding-callout--rear" }, [
      svgSpan(doc, ICONS.monitor),
      el(doc, "div", {}, [
        el(doc, "strong", { text: "Back-seat screen & standby" }),
        el(doc, "span", {
          text: "Pick “Connect as rear-seat display” from the menu at the top right of the PIN screen. It waits quietly until the front screen connects, then starts playing on its own.",
        }),
      ]),
    ]),
  );

  return root;
}

function featureCard(doc: Document, iconSvg: string, title: string, desc: string): HTMLElement {
  return el(doc, "div", { className: "onboarding-feature-card" }, [
    svgSpan(doc, iconSvg, "onboarding-feature-card__icon"),
    el(doc, "div", {}, [el(doc, "strong", { text: title }), el(doc, "p", { text: desc })]),
  ]);
}

function hudRow(doc: Document, iconSvg: string, label: string, description: string): HTMLElement {
  return el(doc, "div", { className: "onboarding-hud-row" }, [
    el(doc, "span", { className: "onboarding-hud-badge" }, [
      svgSpan(doc, iconSvg),
      el(doc, "span", { text: label }),
    ]),
    el(doc, "span", { text: description }),
  ]);
}
