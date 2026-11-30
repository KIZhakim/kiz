interface SaveFileOptions {
  blob: Blob;
  fileName: string;
}

export async function saveFile({ blob, fileName }: SaveFileOptions): Promise<boolean> {
  if ('showSaveFilePicker' in window) {
    const ext = fileName.slice(fileName.lastIndexOf('.'));
    const typeMap: Record<string, { description: string; mime: string }> = {
      '.pdf': { description: 'Fichier PDF', mime: 'application/pdf' },
      '.xlsx': { description: 'Fichier Excel', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
      '.json': { description: 'Fichier JSON', mime: 'application/json' },
    };
    const typeInfo = typeMap[ext] || { description: 'Fichier', mime: 'application/octet-stream' };

    try {
      const handle = await (window as unknown as {
        showSaveFilePicker: (opts: unknown) => Promise<FileSystemFileHandle>;
      }).showSaveFilePicker({
        suggestedName: fileName,
        types: [{
          description: typeInfo.description,
          accept: { [typeInfo.mime]: [ext] },
        }],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return true;
    } catch {
      return false;
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
