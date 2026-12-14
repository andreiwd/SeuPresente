const SUPPORTED_DIRECT_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const MAX_DIRECT_BYTES = 1.5 * 1024 * 1024;
const MAX_DIMENSION = 1400;

function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Falha ao ler imagem selecionada.'));
    img.src = url;
  });
}

/**
 * Normalizes and downscales oversized photos or non-JPEG/PNG/WebP image formats
 * (e.g., GIF, BMP, AVIF) into a fast, crisp JPEG before uploading to the server.
 */
export async function prepareImageForUpload(file: File): Promise<File> {
  const isDirectType = SUPPORTED_DIRECT_MIMES.has(file.type.toLowerCase());
  if (isDirectType && file.size <= MAX_DIRECT_BYTES) {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;

    if (!width || !height) {
      return file;
    }

    const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return file;
    }

    // Paint clean white backdrop for transparent PNG/WebP converted to JPEG
    ctx.fillStyle = '#faf3e7';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.86)
    );
    if (!blob) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'presente';
    return new File([blob], `${baseName}.jpg`, {
      type: 'image/jpeg',
      lastModified: Date.now(),
    });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
