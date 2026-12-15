export interface PreparedImage {
  src: string;
  width: number;
  height: number;
  alt: string;
}

const MAX_INPUT_BYTES = 30 * 1024 * 1024;

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the image."));
    reader.readAsDataURL(blob);
  });
}

/**
 * Decode, downscale and re-encode a user image before storing it in the
 * document. Keeping data URLs under ~1600px avoids blowing up IndexedDB and
 * export sizes.
 */
export async function prepareImageFile(
  file: File,
  options: { maxDimension?: number; quality?: number } = {},
): Promise<PreparedImage> {
  if (!file.type.startsWith("image/")) {
    throw new Error("That file is not an image.");
  }
  if (file.type === "image/svg+xml") {
    throw new Error("SVG images are not supported. Please upload a PNG, JPG, WebP or GIF.");
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error("That image is larger than 30 MB.");
  }
  const maxDimension = options.maxDimension ?? 1600;
  const quality = options.quality ?? 0.85;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("This image could not be decoded. Try a PNG, JPG or WebP file.");
  }
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("Your browser could not process images.");
  }
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  try {
    context.drawImage(bitmap, 0, 0, width, height);
  } finally {
    bitmap.close();
  }
  const alt = file.name
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .trim()
    .slice(0, 120);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", quality),
  );
  if (blob) {
    return { src: await readBlobAsDataUrl(blob), width, height, alt };
  }
  // Browsers without WebP encoding may fall back to PNG from toBlob.
  const pngBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (pngBlob) {
    return { src: await readBlobAsDataUrl(pngBlob), width, height, alt };
  }
  throw new Error("Your browser could not encode this image.");
}

/** Wait for an image URL to load and return its natural size. */
export function loadImageDimensions(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    let settled = false;
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      callback();
    };
    const timer = window.setTimeout(
      () => finish(() => reject(new Error("The image took too long to load."))),
      15_000,
    );
    image.onload = () =>
      finish(() => {
        window.clearTimeout(timer);
        resolve({ width: image.naturalWidth, height: image.naturalHeight });
      });
    image.onerror = () =>
      finish(() => {
        window.clearTimeout(timer);
        reject(new Error("That image could not be loaded."));
      });
    image.src = src;
  });
}
