export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

export const ALLOWED_IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];

export const IMAGE_ACCEPT_ATTR =
  'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp';

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Validates that a selected File is PNG, JPG, JPEG, or WEBP and <= 5 MB.
 */
export function validateImageFile(file) {
  if (!file) {
    return { valid: false, error: 'No file selected.' };
  }

  const fileName = (file.name || '').toLowerCase();
  const hasValidExt = ALLOWED_IMAGE_EXTENSIONS.some((ext) =>
    fileName.endsWith(ext)
  );
  const hasValidMime = file.type
    ? ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())
    : false;

  if (!hasValidMime && !hasValidExt) {
    return {
      valid: false,
      error:
        'Invalid file type. Please choose a PNG, JPG, JPEG, or WEBP image.',
    };
  }

  if (file.type && !hasValidMime) {
    return {
      valid: false,
      error:
        'Unsupported image format. Only PNG, JPG, JPEG, and WEBP files are allowed.',
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: 'The selected image file is empty. Please choose another file.',
    };
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: `Image size (${formatFileSize(file.size)}) exceeds the 5 MB limit.`,
    };
  }

  return { valid: true, error: '' };
}

/**
 * Validates and compresses an uploaded image file into a lightweight Data URL
 * (max 800px) so it previews immediately and persists reliably in localStorage.
 */
export function processImageFile(file) {
  const validation = validateImageFile(file);
  if (!validation.valid) {
    return Promise.reject(new Error(validation.error));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () =>
      reject(new Error('Could not read the selected image file.'));

    reader.onload = () => {
      const rawDataUrl = reader.result;
      const img = new Image();
      img.onerror = () =>
        reject(
          new Error(
            'Could not load image preview. The file may be corrupted.'
          )
        );

      img.onload = () => {
        const maxDimension = 800;
        const largestSide = Math.max(img.width, img.height);
        const scale = largestSide > maxDimension ? maxDimension / largestSide : 1;

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            dataUrl: rawDataUrl,
            name: file.name,
            sizeLabel: formatFileSize(file.size),
          });
          return;
        }

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        // Preserve PNG/WEBP format when small; use JPEG 0.82 otherwise for compact storage
        const outputMime =
          file.type === 'image/png' || file.type === 'image/webp'
            ? file.type
            : 'image/jpeg';
        const compressedUrl = canvas.toDataURL(outputMime, 0.82);

        resolve({
          dataUrl: compressedUrl,
          name: file.name,
          sizeLabel: formatFileSize(file.size),
        });
      };

      img.src = rawDataUrl;
    };

    reader.readAsDataURL(file);
  });
}
