/**
 * Maps a session/experiment status string (as returned by the API) to one of
 * the four semantic tones used by the StatusPill component.
 *
 * The mapping is intentionally broad so that it also covers future status
 * values that follow the same naming conventions.
 */
export function statusToTone(
  status: string,
): "success" | "warning" | "danger" | "info" {
  const v = status.toLowerCase();
  if (v.includes("complete") || v.includes("done") || v.includes("final"))
    return "success";
  if (v.includes("cancel") || v.includes("error") || v.includes("fail"))
    return "danger";
  if (v.includes("progress") || v.includes("active") || v.includes("running"))
    return "info";
  return "warning";
}
