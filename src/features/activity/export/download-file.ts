/**
 * Hands the browser a file to save, built in the page: no server and no
 * package. The text becomes a `Blob`, a temporary address points at it,
 * a hidden `<a download>` is clicked, and the address is released again
 * so the file does not stay in memory.
 */
export function downloadTextFile(fileName: string, text: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.hidden = true;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    // Released on the next turn, after the browser has started the download.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}
