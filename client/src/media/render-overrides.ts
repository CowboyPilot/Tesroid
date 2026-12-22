// Per-browser troubleshooting switches, read from the page URL so they can be tried in the car
// without rebuilding: ?decoder=software and/or ?desync=0
export interface RenderOverrides {
  readonly softwareDecode: boolean;
  readonly desynchronized: boolean;
}

export function readRenderOverrides(
  search: string = globalThis.location?.search ?? "",
): RenderOverrides {
  const params = new URLSearchParams(search);
  return {
    softwareDecode: params.get("decoder") === "software",
    desynchronized: params.get("desync") !== "0",
  };
}
