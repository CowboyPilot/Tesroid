import type { HealthResponse } from "@tesroid/shared";
import { type AppState, type AppStore, isPrimaryAuthorityRole } from "../../state/index.js";
import { el, getDoc, touchButton } from "../dom.js";
import { ICONS, svgSpan } from "../icons.js";

export class ViewportOverlayView {
  private readonly store: AppStore;
  private container: HTMLElement | null = null;
  private lastRenderKey: string | null = null;

  // Spec: docs/specs/07-ui-hud-settings.md#2.1
  constructor(store: AppStore) {
    this.store = store;
  }

  // Spec: docs/specs/02-session-multidisplay.md#2.1
  mount(container: HTMLElement): void {
    this.container = container;
    this.lastRenderKey = null;
    this.render(this.store.getState());
  }

  // Spec: docs/specs/07-ui-hud-settings.md#2.1
  unmount(): void {
    if (this.container !== null) {
      this.container.replaceChildren();
    }
    this.lastRenderKey = null;
    this.container = null;
  }

  // Spec: docs/specs/07-ui-hud-settings.md#2.1
  render(state: AppState): void {
    if (this.container === null) {
      return;
    }

    const renderKey = [
      state.route,
      state.role ?? "",
      state.powerState,
      state.wsStatus,
      state.localBufferSurvivalActive ? "1" : "0",
      state.audioUnlockNeeded ? "1" : "0",
      state.errorBanner ?? "",
      state.health?.powerState ?? "",
      state.health?.encoder.running ? "1" : "0",
    ].join("|");
    if (renderKey === this.lastRenderKey) {
      return;
    }
    this.lastRenderKey = renderKey;

    if (state.route !== "STREAMING") {
      this.container.replaceChildren();
      return;
    }

    const doc = getDoc(this.container);
    const isPrimary = isPrimaryAuthorityRole(state.role);

    if (state.role === "SECONDARY_STANDBY") {
      this.container.replaceChildren(
        el(
          doc,
          "div",
          {
            className: "viewport-overlay",
            attrs: { "data-testid": "overlay-rear-standby" },
          },
          [
            el(doc, "div", { className: "notice-card" }, [
              svgSpan(doc, ICONS.monitor),
              el(doc, "h2", { text: "Rear-seat standby" }),
              el(doc, "p", {
                text: "Playback starts automatically when the front (primary) display connects.",
              }),
              touchButton(
                doc,
                "Disconnect",
                () => {
                  this.store.disconnectExplicit();
                },
                { className: "btn btn--danger", attrs: { "data-action": "standby-disconnect" } },
              ),
            ]),
          ],
        ),
      );
      return;
    }

    if (state.powerState === "SLEEP_PAUSED") {
      const overlay = el(doc, "div", {
        className: "viewport-overlay",
        attrs: { "data-testid": "overlay-sleep-paused" },
      });
      if (isPrimary) {
        overlay.addEventListener("click", (event) => {
          const target = event.target as HTMLElement | null;
          if (target?.getAttribute("data-action") === "sleep-disconnect") {
            return;
          }
          void this.store.resumeSystem();
        });
      }
      const actions = el(doc, "div", { className: "row-actions" });
      if (isPrimary) {
        actions.appendChild(
          touchButton(
            doc,
            "Resume",
            () => {
              void this.store.resumeSystem();
            },
            { className: "btn btn--primary", attrs: { "data-action": "sleep-resume" } },
          ),
        );
      }
      actions.appendChild(
        touchButton(
          doc,
          "Disconnect",
          () => {
            this.store.disconnectExplicit();
          },
          { className: "btn btn--danger", attrs: { "data-action": "sleep-disconnect" } },
        ),
      );

      // 仕様 07 AC-07B: スリープ中も Browser/配信の稼働状態バッジをヘルス API 実データで示す。
      overlay.appendChild(
        el(doc, "div", { className: "notice-card" }, [
          el(doc, "div", { className: "spinner", attrs: { "data-testid": "overlay-spinner" } }),
          el(doc, "h2", { text: "Sleeping" }),
          el(doc, "p", {
            text: isPrimary
              ? "Tap the screen or “Resume” to restart the browser."
              : "Waiting for the primary device to resume.",
          }),
          this.buildStatusRow(doc, state.health),
          actions,
        ]),
      );
      this.container.replaceChildren(overlay);
      return;
    }

    if (state.powerState === "STARTING" || state.powerState === "STOPPED") {
      // Spec: docs/specs/07-ui-hud-settings.md#2.4 (AC-07) — スピナーと Browser/配信の稼働状態バッジをヘルス API 実データで示す。
      const statusRow = this.buildStatusRow(doc, state.health);
      this.container.replaceChildren(
        el(
          doc,
          "div",
          {
            className: "viewport-overlay",
            attrs: { "data-testid": "overlay-starting" },
          },
          [
            el(doc, "div", { className: "notice-card" }, [
              el(doc, "div", { className: "spinner", attrs: { "data-testid": "overlay-spinner" } }),
              el(doc, "h2", { text: "Starting..." }),
              el(doc, "p", { text: "Starting the virtual browser and encoder." }),
              statusRow,
            ]),
          ],
        ),
      );
      return;
    }

    if (state.powerState === "RESTARTING") {
      this.container.replaceChildren(
        el(
          doc,
          "div",
          {
            className: "viewport-overlay",
            attrs: { "data-testid": "overlay-restarting" },
          },
          [
            el(doc, "div", { className: "notice-card" }, [
              el(doc, "div", { className: "spinner" }),
              el(doc, "h2", { text: "Resuming / restarting..." }),
              el(doc, "p", { text: "Restarting the virtual browser and stream." }),
            ]),
          ],
        ),
      );
      return;
    }

    if (state.powerState === "ERROR") {
      this.container.replaceChildren(
        el(
          doc,
          "div",
          {
            className: "viewport-overlay",
            attrs: { "data-testid": "overlay-error" },
          },
          [
            el(doc, "div", { className: "notice-card" }, [
              svgSpan(doc, ICONS.alertLarge),
              el(doc, "h2", { text: "An error occurred" }),
              el(doc, "p", {
                text: state.errorBanner ?? "The browser or encoder encountered a problem.",
              }),
              el(doc, "div", { className: "row-actions" }, [
                ...(isPrimary
                  ? [
                      touchButton(
                        doc,
                        "Restart browser",
                        () => {
                          void this.store.restartBrowser();
                        },
                        {
                          className: "btn btn--primary",
                          attrs: { "data-action": "error-restart" },
                        },
                      ),
                    ]
                  : []),
                touchButton(
                  doc,
                  "Disconnect",
                  () => {
                    this.store.disconnectExplicit();
                  },
                  { className: "btn btn--danger", attrs: { "data-action": "error-disconnect" } },
                ),
              ]),
            ]),
          ],
        ),
      );
      return;
    }

    if (state.wsStatus !== "CONNECTED" && !state.localBufferSurvivalActive) {
      this.container.replaceChildren(
        el(
          doc,
          "div",
          {
            className: "viewport-overlay",
            attrs: { "data-testid": "overlay-disconnected" },
          },
          [
            el(doc, "div", { className: "notice-card" }, [
              el(doc, "div", { className: "spinner" }),
              el(doc, "h2", { text: "Reconnecting..." }),
              el(doc, "p", { text: "Restoring the connection to the server." }),
              touchButton(
                doc,
                "Disconnect",
                () => {
                  this.store.disconnectExplicit();
                },
                {
                  className: "btn btn--danger",
                  attrs: { "data-action": "disconnect-from-overlay" },
                },
              ),
            ]),
          ],
        ),
      );
      return;
    }

    if (state.audioUnlockNeeded && isPrimary) {
      const unlockBtn = el(
        doc,
        "button",
        {
          className: "btn btn--primary",
          attrs: { type: "button", "data-action": "unlock-audio" },
        },
        [svgSpan(doc, ICONS.volume2), el(doc, "span", { text: "Tap to enable audio" })],
      );
      unlockBtn.addEventListener("click", () => {
        void this.store.unlockAudioOnGesture();
      });
      this.container.replaceChildren(
        el(doc, "div", { className: "audio-unlock-banner" }, [unlockBtn]),
      );
      return;
    }

    this.container.replaceChildren();
  }

  // 仕様 07 AC-07B: 稼働状態バッジはヘルス API 実データのみを反映する（起動中・スリープ中共通）。
  private buildStatusRow(
    doc: ReturnType<typeof getDoc>,
    health: HealthResponse | null,
  ): HTMLElement {
    const browserLabel =
      health === null
        ? "Checking"
        : health.powerState === "ACTIVE"
          ? "Running"
          : health.powerState === "STARTING"
            ? "Preparing"
            : health.powerState === "SLEEP_PAUSED"
              ? "Paused"
              : health.powerState === "RESTARTING"
                ? "Restarting"
                : "Stopped";
    const browserOn = health !== null && health.powerState === "ACTIVE";
    const encoderRunning = health?.encoder.running === true;
    return el(doc, "div", { className: "overlay-status-row" }, [
      el(
        doc,
        "span",
        {
          className: browserOn ? "hud-badge status-badge--on" : "hud-badge status-badge--off",
          attrs: { "data-testid": "overlay-badge-browser" },
        },
        [
          el(doc, "span", { className: "status-dot" }),
          el(doc, "span", { text: `Browser: ${browserLabel}` }),
        ],
      ),
      el(
        doc,
        "span",
        {
          className: encoderRunning ? "hud-badge status-badge--on" : "hud-badge status-badge--off",
          attrs: { "data-testid": "overlay-badge-encoder" },
        },
        [
          el(doc, "span", { className: "status-dot" }),
          el(doc, "span", { text: `Stream: ${encoderRunning ? "Sending" : "Standby"}` }),
        ],
      ),
    ]);
  }
}
