import {
  AUDIO_BITRATE_OPTIONS,
  DISPLAY_SCALE_UI_OPTIONS,
  TARGET_BUFFER_MS_OPTIONS,
} from "@tesroid/shared";
import type { AppState } from "../../../state/index.js";
import { el, touchButton } from "../../dom.js";
import { ICONS, svgSpan } from "../../icons.js";
import { pickerControl } from "../../touch-picker.js";
import type { GeneralTabContext } from "./context.js";
import type { GeneralDraft } from "./draft.js";
import { renderPerformanceSection } from "./performance-section.js";

function displayScaleLabel(scale: number): string {
  return scale === 100 ? "100% (default)" : `${scale}%`;
}

const TARGET_BUFFER_GUIDANCE: Readonly<Record<number, string>> = {
  0: "Off 0.1s (ultra-low latency)",
  2000: "Light 2s (for Intel/MCU2, ~280KB)",
  5000: "Standard 5s (city driving, ~700KB)",
  10000: "Recommended 10s (default; tunnels/suburbs; Ryzen)",
  20000: "Extended 20s (mountains/long tunnels, ~13MB)",
  30000: "Max 30s (weak signal, maximum resilience, ~19MB)",
};

function targetBufferLabel(ms: number): string {
  return TARGET_BUFFER_GUIDANCE[ms] ?? `${ms.toLocaleString("en-US")} ms`;
}

function audioBitrateLabel(bps: number): string {
  const kbps = Math.round(bps / 1_000);
  return bps === 128_000 ? `${kbps} kbps (default)` : `${kbps} kbps`;
}

export interface GeneralTabState {
  error: string | null;
  statusMessage: string | null;
}

export function createGeneralTabState(): GeneralTabState {
  return { error: null, statusMessage: null };
}

export function resetGeneralTabState(tab: GeneralTabState): void {
  tab.error = null;
  tab.statusMessage = null;
}

// Spec: docs/specs/07-ui-hud-settings.md#2.4 (AC-16)
export function renderGeneralTab(
  doc: Document,
  state: AppState,
  draft: GeneralDraft | null,
  ctx: GeneralTabContext,
  tab: GeneralTabState,
  onChangePin: (draft: GeneralDraft) => Promise<void>,
  onOpenFactoryReset: () => void,
): HTMLElement {
  const root = el(doc, "div", {
    className: "settings-stack",
    attrs: { "data-testid": "settings-tab-general" },
  });

  if (draft === null) {
    root.appendChild(el(doc, "p", { text: "Loading settings..." }));
    return root;
  }

  const err = tab.error ?? state.errorBanner;
  if (err !== null) {
    root.appendChild(
      el(doc, "div", {
        className: "error-banner",
        text: err,
        attrs: { "data-testid": "settings-general-error" },
      }),
    );
  }
  if (tab.statusMessage !== null) {
    root.appendChild(
      el(doc, "div", {
        className: "success-banner",
        text: tab.statusMessage,
        attrs: { "data-testid": "settings-general-status" },
      }),
    );
  }

  // 1. 表示・バッファ・音声（最頻出セクションを最上部へ配置し、選択と同時に即時保存）
  const scaleControl = pickerControl(
    doc,
    "settings-display-scale",
    displayScaleLabel(draft.displayScale),
    () => {
      void ctx
        .openOptionPicker(
          doc,
          "settings-display-scale",
          "Browser zoom",
          DISPLAY_SCALE_UI_OPTIONS.map((scale) => ({
            label: displayScaleLabel(scale),
            value: scale,
          })),
          draft.displayScale,
        )
        .then((value) => {
          if (value === null) {
            return;
          }
          draft.displayScale = value;
          void ctx.savePatch({ stream: { displayScale: value } });
        });
    },
    { disabled: ctx.isReadOnly },
  );

  const audioControl = pickerControl(
    doc,
    "settings-audio-bitrate",
    audioBitrateLabel(draft.audioBitrate),
    () => {
      void ctx
        .openOptionPicker(
          doc,
          "settings-audio-bitrate",
          "Audio bitrate",
          AUDIO_BITRATE_OPTIONS.map((bps) => ({
            label: audioBitrateLabel(bps),
            value: bps,
          })),
          draft.audioBitrate,
        )
        .then((value) => {
          if (value === null) {
            return;
          }
          draft.audioBitrate = value;
          void ctx.savePatch({ stream: { audioBitrate: value } });
        });
    },
    { disabled: ctx.isReadOnly },
  );

  const bufferControl = pickerControl(
    doc,
    "settings-target-buffer",
    targetBufferLabel(draft.targetBufferMs),
    () => {
      void ctx
        .openOptionPicker(
          doc,
          "settings-target-buffer",
          "Buffer depth",
          TARGET_BUFFER_MS_OPTIONS.map((ms) => ({
            label: targetBufferLabel(ms),
            value: ms,
          })),
          draft.targetBufferMs,
        )
        .then((value) => {
          if (value === null) {
            return;
          }
          draft.targetBufferMs = value;
          void ctx.savePatch({ stream: { targetBufferMs: value } });
        });
    },
    { disabled: ctx.isReadOnly },
  );

  root.appendChild(
    el(doc, "div", { className: "settings-section settings-section--compact" }, [
      el(doc, "div", { className: "settings-section__head" }, [
        el(doc, "div", { className: "settings-section__title" }, [
          svgSpan(doc, ICONS.monitor),
          el(doc, "span", { text: "Display, buffer & audio" }),
        ]),
        el(doc, "span", { className: "settings-auto-badge", text: "Changes apply immediately" }),
      ]),
      el(doc, "div", { className: "settings-grid-2" }, [
        el(doc, "div", { className: "form-field form-field--compact" }, [
          el(doc, "label", { text: "Browser zoom" }),
          scaleControl,
        ]),
        el(doc, "div", { className: "form-field form-field--compact" }, [
          el(doc, "label", { text: "Audio bitrate" }),
          audioControl,
        ]),
      ]),
      el(doc, "div", { className: "form-field form-field--compact" }, [
        el(doc, "label", { text: "Buffer depth" }),
        bufferControl,
      ]),
    ]),
  );

  // 2. サーバー映像パフォーマンス & クライアント負荷プロファイル
  root.appendChild(renderPerformanceSection(doc, state, draft, ctx));

  // 3. セキュリティ (PIN 変更) — 変更頻度が低いため最下部へ配置し、誤送信防止のため専用ボタンで確定
  const pinInput = el(doc, "input", {
    className: "form-input form-input--compact",
    attrs: {
      type: "password",
      inputmode: "numeric",
      placeholder: "New PIN (4-8 digits)",
      "data-testid": "settings-pin-input",
    },
  });
  pinInput.value = draft.pin;
  pinInput.disabled = ctx.isReadOnly;
  pinInput.addEventListener("input", () => {
    draft.pin = pinInput.value;
  });

  root.appendChild(
    el(doc, "div", { className: "settings-section settings-section--compact" }, [
      el(doc, "div", { className: "settings-section__title" }, [
        svgSpan(doc, ICONS.lock),
        el(doc, "span", { text: "Security (change PIN)" }),
      ]),
      el(doc, "div", { className: "settings-inline-row" }, [
        pinInput,
        touchButton(
          doc,
          "Change PIN",
          () => {
            void onChangePin(draft);
          },
          {
            className: "btn btn--secondary btn--sm",
            disabled: ctx.isReadOnly,
            attrs: { "data-action": "settings-pin-save" },
          },
        ),
      ]),
    ]),
  );

  // 4. データ初期化（完全リセット）— いつでもオンボードガイドからやり直せる導線
  root.appendChild(
    el(doc, "div", { className: "settings-section settings-section--compact" }, [
      el(doc, "div", { className: "settings-section__title" }, [
        svgSpan(doc, ICONS.alert),
        el(doc, "span", { text: "Data reset (full reset)" }),
      ]),
      el(doc, "p", {
        className: "form-hint",
        text: "Deletes all saved settings, the PIN and browser logins, restarts the container, and starts over from the onboarding guide.",
      }),
      el(doc, "div", { className: "row-actions" }, [
        touchButton(doc, "Fully reset saved data", onOpenFactoryReset, {
          className: "btn btn--danger btn--sm",
          disabled: ctx.isReadOnly,
          attrs: { "data-action": "settings-factory-reset" },
        }),
      ]),
    ]),
  );

  return root;
}
