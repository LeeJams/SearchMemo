export const canShareText =
  typeof navigator !== "undefined" && typeof navigator.share === "function";

export async function writeClipboard(text) {
  // Preserve permission errors instead of treating a failed legacy copy as success.
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const field = document.createElement("textarea");
  field.value = text;
  field.style.cssText = "position:fixed;opacity:0;pointer-events:none";
  document.body.appendChild(field);
  try {
    field.select();
    return document.execCommand("copy");
  } finally {
    field.remove();
  }
}

export function shareMemoText(text) {
  return navigator.share({ text });
}
