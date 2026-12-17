import { AUTH_SECURITY_CONSTANTS, isValidPin } from "@tesroid/shared";
import type { AppState, AppStore } from "../../state/index.js";
import { el, getDoc, touchButton } from "../dom.js";
import { ICONS, svgSpan } from "../icons.js";

const KEYPAD_KEYS: readonly {
  readonly value: string;
  readonly label: string;
  readonly cls: string;
}[] = [
  { value: "1", label: "1", cls: "keypad-btn" },
  { value: "2", label: "2", cls: "keypad-btn" },
  { value: "3", label: "3", cls: "keypad-btn" },
  { value: "4", label: "4", cls: "keypad-btn" },
  { value: "5", label: "5", cls: "keypad-btn" },
  { value: "6", label: "6", cls: "keypad-btn" },
  { value: "7", label: "7", cls: "keypad-btn" },
  { value: "8", label: "8", cls: "keypad-btn" },
  { value: "9", label: "9", cls: "keypad-btn" },
  { value: "Clear", label: "C", cls: "keypad-btn keypad-btn--clear" },
  { value: "0", label: "0", cls: "keypad-btn" },
  { value: "⌫", label: "⌫", cls: "keypad-btn keypad-btn--backspace" },
];

// Spec: docs/specs/07-ui-hud-settings.md#2.5 (AC-17)
export class LegacyResetView {
  private readonly store: AppStore;
  private container: HTMLElement | null = null;
  private pinBuffer = "";
  private confirmedWithoutPin = false;
  private localError: string | null = null;
  private submitting = false;

  constructor(store: AppStore) {
    this.store = store;
  }

  mount(container: HTMLElement): void {
    this.container = container;
    this.render(this.store.getState());
  }

  unmount(): void {
    if (this.container !== null) {
      this.container.replaceChildren();
      this.container.className = "";
    }
    this.container = null;
  }

  render(state: AppState): void {
    if (this.container === null) {
      return;
    }

    if (state.route !== "LEGACY_MIGRATION" && state.route !== "RESTARTING") {
      if (this.container.children.length > 0) {
        this.container.replaceChildren();
      }
      this.container.className = "";
      this.pinBuffer = "";
      this.confirmedWithoutPin = false;
      this.localError = null;
      this.submitting = false;
      return;
    }

    const doc = getDoc(this.container);
    this.container.className = "screen-shell";
    if (state.route === "RESTARTING") {
      this.renderRestarting(doc, state);
      return;
    }

    this.renderLegacyMigration(doc, state);
  }

  private renderLegacyMigration(doc: Document, state: AppState): void {
    if (this.container === null) {
      return;
    }
    const pinRequired = state.systemStatus?.legacyPinRequired === true;
    const isWarning =
      state.remainingPinAttempts < AUTH_SECURITY_CONSTANTS.warningRemainingThreshold;

    const card = el(doc, "section", {
      className: "screen-card",
      attrs: { "data-testid": "legacy-migration-screen" },
    });

    card.appendChild(
      el(doc, "div", { className: "screen-topbar" }, [
        el(doc, "span", { className: "screen-topbar__title" }, [
          svgSpan(doc, ICONS.alert),
          el(doc, "span", { text: "Old V0.X data found" }),
        ]),
      ]),
    );

    card.appendChild(
      el(doc, "p", {
        className: "form-hint",
        text: "Tesroid V2 stores settings and the browser profile differently, so old V0.X data can't be reused. Wipe it (old settings, browser logins, logs), restart the container, and set things up again from the guide.",
      }),
    );

    const err = this.localError ?? state.errorBanner;
    if (err !== null) {
      card.appendChild(
        el(doc, "div", {
          className: "error-banner",
          text: err,
          attrs: { "data-testid": "legacy-reset-error" },
        }),
      );
    }

    if (pinRequired) {
      card.appendChild(
        el(doc, "p", {
          className: "form-hint",
          text: "For security, enter the PIN you set in the old version (V0.X) to approve the reset.",
        }),
      );
      card.appendChild(
        el(doc, "div", {
          className: isWarning ? "attempts-badge attempts-badge--warn" : "attempts-badge",
          text: `Attempts remaining: ${state.remainingPinAttempts}`,
          attrs: { "data-testid": "legacy-reset-attempts" },
        }),
      );
      card.appendChild(
        el(doc, "div", {
          className: this.pinBuffer.length > 0 ? "pin-display" : "pin-display pin-display--empty",
          text: this.pinBuffer.length > 0 ? "●".repeat(this.pinBuffer.length) : "Enter old PIN",
          attrs: { "data-testid": "legacy-pin-display" },
        }),
      );

      const keypad = el(doc, "div", {
        className: "keypad-grid",
        attrs: { "data-testid": "legacy-keypad" },
      });
      for (const item of KEYPAD_KEYS) {
        keypad.appendChild(
          touchButton(
            doc,
            item.label,
            () => {
              this.handleKey(item.value);
            },
            { className: item.cls, attrs: { "data-legacy-key": item.value } },
          ),
        );
      }
      card.appendChild(keypad);
    } else {
      const toggleBtn = touchButton(
        doc,
        this.confirmedWithoutPin
          ? "☑ I agree to permanently delete all saved data and reset"
          : "☐ I agree to permanently delete all saved data and reset",
        () => {
          this.confirmedWithoutPin = !this.confirmedWithoutPin;
          this.localError = null;
          this.render(this.store.getState());
        },
        {
          className: this.confirmedWithoutPin ? "btn btn--primary" : "btn btn--secondary",
          attrs: { "data-action": "legacy-confirm-toggle" },
        },
      );
      card.appendChild(toggleBtn);
    }

    const submitBtn = touchButton(
      doc,
      this.submitting ? "Resetting..." : "Reset data and restart",
      () => {
        void this.submit(pinRequired);
      },
      {
        className: "btn btn--danger",
        attrs: { "data-action": "legacy-reset-submit" },
      },
    );
    submitBtn.disabled = this.submitting || (!pinRequired && !this.confirmedWithoutPin);
    card.appendChild(el(doc, "div", { className: "row-actions" }, [submitBtn]));

    this.container.replaceChildren(card);
  }

  private renderRestarting(doc: Document, state: AppState): void {
    if (this.container === null) {
      return;
    }
    const card = el(doc, "section", {
      className: "screen-card status-card",
      attrs: { "data-testid": "restarting-screen" },
    });

    card.appendChild(el(doc, "div", { className: "spinner" }));
    card.appendChild(el(doc, "h2", { text: "Restarting the container" }));
    card.appendChild(
      el(doc, "p", {
        text: "All saved data was reset. Waiting for the container to come back; the onboarding guide will appear automatically.",
      }),
    );

    if (state.errorBanner !== null) {
      card.appendChild(
        el(doc, "div", {
          className: "error-banner",
          text: state.errorBanner,
          attrs: { "data-testid": "restarting-error" },
        }),
      );
      card.appendChild(
        el(doc, "div", { className: "row-actions" }, [
          touchButton(
            doc,
            "Check again",
            () => {
              void this.store.retryRestartCheck();
            },
            {
              className: "btn btn--primary",
              attrs: { "data-action": "restarting-retry" },
            },
          ),
        ]),
      );
    }

    this.container.replaceChildren(card);
  }

  private handleKey(key: string): void {
    this.localError = null;
    if (key === "Clear") {
      this.pinBuffer = "";
    } else if (key === "⌫") {
      this.pinBuffer = this.pinBuffer.slice(0, -1);
    } else if (this.pinBuffer.length < 8) {
      this.pinBuffer += key;
    }
    this.render(this.store.getState());
  }

  private async submit(pinRequired: boolean): Promise<void> {
    if (this.submitting) {
      return;
    }
    if (pinRequired && !isValidPin(this.pinBuffer)) {
      this.localError = "The old PIN must be 4-8 digits";
      this.render(this.store.getState());
      return;
    }
    if (!pinRequired && !this.confirmedWithoutPin) {
      this.localError = "Tap to agree to the reset";
      this.render(this.store.getState());
      return;
    }
    this.localError = null;
    this.submitting = true;
    this.render(this.store.getState());
    const ok = await this.store.submitLegacyReset(pinRequired ? this.pinBuffer : undefined);
    this.submitting = false;
    if (!ok) {
      this.pinBuffer = "";
      this.render(this.store.getState());
    }
  }
}
