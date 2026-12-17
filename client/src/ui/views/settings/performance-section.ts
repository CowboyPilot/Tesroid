import {
  CLIENT_PROFILE_NAMES,
  type ClientProfileName,
  CPU_PERFORMANCE_PRESETS,
  type EncoderBackend,
  GPU_PERFORMANCE_PRESETS,
  isPresetCompatibleWithBackend,
  resolveClientProfile,
  type VideoPerformancePreset,
} from "@tesroid/shared";
import type { AppState } from "../../../state/index.js";
import { el } from "../../dom.js";
import { ICONS, svgSpan } from "../../icons.js";
import { pickerControl } from "../../touch-picker.js";
import type { GeneralTabContext } from "./context.js";
import { type GeneralDraft, parseAllowedFpsText } from "./draft.js";
import { renderVaapiDetails } from "./vaapi-details.js";

const PRESET_LABELS: Readonly<Record<VideoPerformancePreset, string>> = {
  high: "High quality GPU (max 1920)",
  balanced: "Standard GPU (max 1280)",
  low_power: "Power-saving GPU (max 960)",
  cpu_balanced: "Standard CPU (max 1280)",
  cpu_low_power: "Power-saving CPU (max 960)",
  custom: "Custom",
};

const PROFILE_LABELS: Readonly<Record<ClientProfileName, string>> = {
  standard: "Standard (Ryzen/MCU3 recommended)",
  lightweight: "Lightweight (Intel/MCU2, 65% / 30fps cap)",
  custom: "Custom (advanced)",
};

// Spec: docs/specs/07-ui-hud-settings.md#2.4 (AC-09, AC-12, AC-16)
export function renderPerformanceSection(
  doc: Document,
  state: AppState,
  draft: GeneralDraft,
  ctx: GeneralTabContext,
): HTMLElement {
  const health = state.health;
  const backend: EncoderBackend = health?.encoder.backend ?? "vaapi";
  const backendLabel = health === null ? "Loading..." : health.encoder.backend.toUpperCase();
  const resInfo =
    health !== null
      ? `${health.encoder.captureResolution.width}×${health.encoder.captureResolution.height} → ${health.encoder.encodeResolution.width}×${health.encoder.encodeResolution.height}`
      : "Detecting resolution";

  const availablePresets: readonly VideoPerformancePreset[] =
    backend === "software" ? CPU_PERFORMANCE_PRESETS : GPU_PERFORMANCE_PRESETS;
  const effectivePreset: VideoPerformancePreset = isPresetCompatibleWithBackend(
    draft.preset,
    backend,
  )
    ? draft.preset
    : "custom";
  const isCustomPreset = effectivePreset === "custom";

  const presetControl = pickerControl(
    doc,
    "settings-video-preset",
    PRESET_LABELS[effectivePreset],
    () => {
      void ctx
        .openOptionPicker(
          doc,
          "settings-video-preset",
          "Server video preset",
          availablePresets.map((p) => ({ label: PRESET_LABELS[p], value: p })),
          effectivePreset,
        )
        .then((value) => {
          if (value === null) {
            return;
          }
          draft.preset = value;
          void ctx.savePatch({ stream: { preset: value } });
        });
    },
    { disabled: ctx.isReadOnly },
  );

  const profileControl = pickerControl(
    doc,
    "settings-client-profile",
    PROFILE_LABELS[draft.clientProfileActive],
    () => {
      void ctx
        .openOptionPicker(
          doc,
          "settings-client-profile",
          "Client load profile",
          CLIENT_PROFILE_NAMES.map((name) => ({ label: PROFILE_LABELS[name], value: name })),
          draft.clientProfileActive,
        )
        .then((value) => {
          if (value === null) {
            return;
          }
          draft.clientProfileActive = value;
          void ctx.savePatch({
            stream: { clientProfile: { active: value } },
          });
        });
    },
    { disabled: ctx.isReadOnly },
  );

  const children: HTMLElement[] = [
    el(doc, "div", { className: "settings-section__head" }, [
      el(doc, "div", { className: "settings-section__title" }, [
        svgSpan(doc, ICONS.zap),
        el(doc, "span", { text: "Video performance & load" }),
      ]),
      el(
        doc,
        "span",
        {
          className: "encoder-status-chip",
          attrs: { "data-testid": "settings-encoder-health" },
        },
        [el(doc, "strong", { text: backendLabel }), el(doc, "span", { text: resInfo })],
      ),
    ]),
  ];

  if (health?.encoder.backend === "software") {
    children.push(
      el(doc, "div", {
        className: "warn-banner",
        text: "Software encoding (libx264) is active. A lightweight preset is recommended to reduce CPU load.",
        attrs: { "data-testid": "settings-software-warning" },
      }),
    );
  }

  children.push(
    el(doc, "div", { className: "settings-grid-2" }, [
      el(doc, "div", { className: "form-field form-field--compact" }, [
        el(doc, "label", { text: "Server video preset" }),
        presetControl,
      ]),
      el(doc, "div", { className: "form-field form-field--compact" }, [
        el(doc, "label", { text: "Client load profile" }),
        profileControl,
      ]),
    ]),
  );

  // サーバー映像の詳細設定（最大辺長・VAAPI 詳細）はカスタム選択時のみ表示する。
  if (isCustomPreset) {
    const maxSizeInput = el(doc, "input", {
      className: "form-input form-input--compact",
      attrs: { type: "number", min: "640", max: "1920", "data-testid": "settings-max-size" },
    });
    maxSizeInput.value = String(draft.maxSize);
    maxSizeInput.disabled = ctx.isReadOnly;
    maxSizeInput.addEventListener("input", () => {
      const parsed = Number(maxSizeInput.value);
      if (Number.isFinite(parsed)) {
        draft.maxSize = parsed;
      }
    });
    maxSizeInput.addEventListener("change", () => {
      const parsed = Number(maxSizeInput.value);
      if (!Number.isFinite(parsed)) {
        return;
      }
      draft.maxSize = parsed;
      draft.preset = "custom";
      void ctx.savePatch({ stream: { preset: "custom", maxSize: parsed } });
    });

    children.push(
      el(doc, "div", { className: "form-field form-field--compact" }, [
        el(doc, "label", { text: "Max encode edge (640-1920px)" }),
        maxSizeInput,
      ]),
    );

    if (backend !== "vaapi") {
      children.push(
        el(doc, "div", {
          className: "form-hint",
          text:
            backend === "nvenc"
              ? "VAAPI advanced settings are disabled while the NVENC backend is in use."
              : "VAAPI advanced settings are disabled while the software (CPU) backend is in use.",
          attrs: { "data-testid": "settings-vaapi-disabled-reason" },
        }),
      );
    } else {
      children.push(renderVaapiDetails(doc, draft, ctx));
    }
  }

  const resolvedProfile = resolveClientProfile({
    active: draft.clientProfileActive,
    custom: {
      scale: draft.customScale,
      allowedFps: parseAllowedFpsText(draft.customAllowedFpsText),
    },
  });
  const previewText = `Load preview: scale ${resolvedProfile.scale.toFixed(2)} / allowed FPS [${resolvedProfile.allowedFps.join(", ")}]${
    resolvedProfile.defaultBitrateBps !== null
      ? ` / baseline ${Math.round(resolvedProfile.defaultBitrateBps / 1_000)} kbps`
      : ""
  }`;
  children.push(
    el(doc, "span", {
      className: "form-hint",
      text: previewText,
      attrs: { "data-testid": "settings-profile-preview" },
    }),
  );

  if (draft.clientProfileActive === "custom") {
    const saveCustomProfile = () => {
      void ctx.savePatch({
        stream: {
          clientProfile: {
            active: "custom",
            custom: {
              scale: draft.customScale,
              allowedFps: parseAllowedFpsText(draft.customAllowedFpsText),
            },
          },
        },
      });
    };

    const customScaleInput = el(doc, "input", {
      className: "form-input form-input--compact",
      attrs: { type: "number", step: "0.05", "data-testid": "settings-custom-scale" },
    });
    customScaleInput.value = String(draft.customScale);
    customScaleInput.disabled = ctx.isReadOnly;
    customScaleInput.addEventListener("input", () => {
      const val = Number(customScaleInput.value);
      if (Number.isFinite(val)) {
        draft.customScale = val;
      }
    });
    customScaleInput.addEventListener("change", () => {
      const val = Number(customScaleInput.value);
      if (!Number.isFinite(val)) {
        return;
      }
      draft.customScale = val;
      saveCustomProfile();
    });

    const customFpsInput = el(doc, "input", {
      className: "form-input form-input--compact",
      attrs: { type: "text", placeholder: "24,30,60", "data-testid": "settings-custom-fps" },
    });
    customFpsInput.value = draft.customAllowedFpsText;
    customFpsInput.disabled = ctx.isReadOnly;
    customFpsInput.addEventListener("input", () => {
      draft.customAllowedFpsText = customFpsInput.value;
    });
    customFpsInput.addEventListener("change", () => {
      draft.customAllowedFpsText = customFpsInput.value;
      saveCustomProfile();
    });

    children.push(
      el(doc, "div", { className: "settings-grid-2" }, [
        el(doc, "div", { className: "form-field form-field--compact" }, [
          el(doc, "label", { text: "Custom scale (0.4-1.0)" }),
          customScaleInput,
        ]),
        el(doc, "div", { className: "form-field form-field--compact" }, [
          el(doc, "label", { text: "Allowed FPS (comma-separated)" }),
          customFpsInput,
        ]),
      ]),
    );
  }

  return el(doc, "div", { className: "settings-section settings-section--compact" }, children);
}
