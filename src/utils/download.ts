/** Saves something held in memory as a file. */
export function download(blob: Blob, fileName: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    // The browser needs the address a moment longer than the click.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
