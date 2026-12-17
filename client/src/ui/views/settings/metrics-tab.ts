import type { AppState } from "../../../state/index.js";
import { el, touchButton } from "../../dom.js";
import { ICONS, svgSpan } from "../../icons.js";
import { type SettingsTabContext, TWO_TAP_WINDOW_MS } from "./context.js";

export interface MetricsTabState {
  clearLogsArmedUntilMs: number | null;
}

export function createMetricsTabState(): MetricsTabState {
  return { clearLogsArmedUntilMs: null };
}

export function resetMetricsTabState(tab: MetricsTabState): void {
  tab.clearLogsArmedUntilMs = null;
}

async function handleClearTelemetryTap(
  ctx: SettingsTabContext,
  tab: MetricsTabState,
): Promise<void> {
  const nowMs = ctx.clock.nowMs();
  if (tab.clearLogsArmedUntilMs !== null && nowMs <= tab.clearLogsArmedUntilMs) {
    tab.clearLogsArmedUntilMs = null;
    await ctx.store.deleteTelemetryLogs();
    ctx.rerender();
    return;
  }
  tab.clearLogsArmedUntilMs = nowMs + TWO_TAP_WINDOW_MS;
  ctx.rerender();
}

export function renderMetricsTab(
  doc: Document,
  state: AppState,
  ctx: SettingsTabContext,
  tab: MetricsTabState,
): HTMLElement {
  const root = el(doc, "div", {
    className: "settings-stack",
    attrs: { "data-testid": "settings-tab-metrics" },
  });

  const summary = state.metricsSummary;
  const grid = el(doc, "div", { className: "metrics-grid metrics-grid--compact" });
  const cards: readonly [string, string, string][] =
    summary === null
      ? [["Status", "Loading aggregate data...", "metric-value"]]
      : [
          [
            "Current / avg FPS",
            `${summary.currentFps.toFixed(1)} / ${summary.avgFps.toFixed(1)}`,
            "metric-value metric-value--green",
          ],
          [
            "Avg / max RTT",
            `${summary.avgRttMs.toFixed(1)} / ${summary.maxRttMs.toFixed(1)} ms`,
            "metric-value metric-value--blue",
          ],
          [
            "Avg bitrate",
            `${summary.avgBitrateKbps.toFixed(0)} kbps`,
            "metric-value metric-value--blue",
          ],
          [
            "Dropped frames",
            `${summary.totalDroppedFrames}`,
            summary.totalDroppedFrames > 0 ? "metric-value metric-value--red" : "metric-value",
          ],
          [
            "Decoder errors",
            `${summary.totalDecoderErrors}`,
            summary.totalDecoderErrors > 0 ? "metric-value metric-value--red" : "metric-value",
          ],
          ["Avg A/V drift", `${summary.avgAvDriftMs.toFixed(1)} ms`, "metric-value"],
          ["Samples", `${summary.sampleCount}`, "metric-value"],
        ];
  for (const [label, value, valueClass] of cards) {
    grid.appendChild(
      el(doc, "div", { className: "metric-card metric-card--compact" }, [
        el(doc, "span", { className: "metric-label", text: label }),
        el(doc, "span", { className: valueClass, text: value }),
      ]),
    );
  }
  root.appendChild(grid);

  const telemetryEnabled = state.settings?.stream.telemetryEnabled ?? false;
  const nowMs = ctx.clock.nowMs();
  const isClearArmed = tab.clearLogsArmedUntilMs !== null && nowMs <= tab.clearLogsArmedUntilMs;

  const clearBtn = el(
    doc,
    "button",
    {
      className: isClearArmed ? "btn btn--danger btn--sm" : "btn btn--warn btn--sm",
      attrs: { type: "button", "data-action": "settings-clear-telemetry" },
    },
    [
      svgSpan(doc, ICONS.trash),
      el(doc, "span", {
        text: isClearArmed ? "Tap again to confirm" : "Clear all server logs",
      }),
    ],
  );
  clearBtn.disabled = ctx.isReadOnly;
  clearBtn.addEventListener("click", () => {
    void handleClearTelemetryTap(ctx, tab);
  });

  root.appendChild(
    el(doc, "div", { className: "settings-section settings-section--compact" }, [
      el(doc, "div", { className: "settings-section__head" }, [
        el(doc, "div", { className: "settings-section__title" }, [
          svgSpan(doc, ICONS.activity),
          el(doc, "span", { text: "Detailed telemetry & logs" }),
        ]),
        el(doc, "div", { className: "settings-head-actions" }, [
          touchButton(
            doc,
            telemetryEnabled ? "Detailed collection: ON" : "Detailed collection: OFF",
            () => {
              void ctx.store.saveSettings({
                stream: { telemetryEnabled: !telemetryEnabled },
              });
            },
            {
              className: telemetryEnabled
                ? "btn btn--primary btn--sm"
                : "btn btn--secondary btn--sm",
              disabled: state.settings === null || ctx.isReadOnly,
              attrs: { "data-action": "settings-toggle-telemetry" },
            },
          ),
          clearBtn,
        ]),
      ]),
    ]),
  );

  return root;
}
