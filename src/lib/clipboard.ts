/* Copies a text. The Clipboard API comes first. Some browsers refuse it (for example a page without https),
   then a temporary text field is selected and copied instead. Returns false when both fail. */
function copyWithTextField(text: string): boolean {
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    field.remove();
  }
}

export async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // refused: use the fallback
    }
  }
  return copyWithTextField(text);
}
