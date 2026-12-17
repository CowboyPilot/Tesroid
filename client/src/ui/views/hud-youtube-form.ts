import { buildYouTubeSearchUrl } from "../../state/index.js";
import { el, touchButton } from "../dom.js";
import { ICONS, svgSpan } from "../icons.js";
import { showToast } from "../toast-view.js";
import type { HudBarKernel } from "./hud-bar-kernel.js";

// Spec: docs/specs/07-ui-hud-settings.md#2.1
export function buildYouTubeSearchDrawer(
  k: HudBarKernel,
  doc: Document,
  disabled: boolean,
): HTMLElement {
  const drawer = el(doc, "div", {
    className: "hud-drawer hud-drawer--youtube",
    attrs: { "data-testid": "drawer-youtube-search" },
  });

  const input = el(doc, "input", {
    className: "virtual-keyboard-input youtube-drawer-input",
    attrs: {
      type: "search",
      placeholder: "Enter a YouTube search term or URL...",
      "data-testid": "hud-youtube-input",
    },
  });
  input.style.userSelect = "text";
  input.value = k.youtubeQueryDraft();
  input.disabled = disabled;
  input.addEventListener("input", () => {
    k.setYoutubeQueryDraft(input.value);
  });

  const submitBtn = el(
    doc,
    "button",
    {
      className: "btn btn--youtube",
      attrs: {
        type: "button",
        "data-action": "youtube-search-submit",
      },
    },
    [svgSpan(doc, ICONS.search), el(doc, "span", { text: "Search" })],
  );
  if (disabled) {
    submitBtn.disabled = true;
  }
  submitBtn.addEventListener("click", () => {
    const targetUrl = buildYouTubeSearchUrl(k.youtubeQueryDraft());
    if (targetUrl === null) {
      showToast(doc, "Enter a search term or URL", "info");
      return;
    }
    k.store.navigateToUrl(targetUrl);
    k.setYoutubeQueryDraft("");
    k.store.closeDrawer();
    showToast(doc, "YouTube search submitted", "success");
  });

  const clearBtn = touchButton(
    doc,
    "Clear",
    () => {
      k.setYoutubeQueryDraft("");
      input.value = "";
      input.focus();
    },
    {
      className: "btn",
      disabled,
      attrs: { "data-action": "youtube-search-clear" },
    },
  );

  const closeBtn = touchButton(
    doc,
    "Close",
    () => {
      k.store.closeDrawer();
    },
    {
      className: "btn",
      attrs: { "data-action": "drawer-close" },
    },
  );

  const row = el(doc, "div", { className: "keyboard-drawer-row" }, [
    input,
    submitBtn,
    clearBtn,
    closeBtn,
  ]);

  drawer.appendChild(row);
  return drawer;
}
