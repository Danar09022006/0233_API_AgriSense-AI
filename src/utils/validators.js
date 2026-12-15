const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

export function isValidEmail(value) {
  return typeof value === 'string' && EMAIL_REGEX.test(value.trim());
}

/**
 * Normalizes either a raw base64 string or a data URI (`data:image/jpeg;base64,...`)
 * into `{ data, mimeType }`.
 */
export function parseBase64Image(input, fallbackMimeType = 'image/jpeg') {
  if (typeof input !== 'string' || !input.trim()) {
    return null;
  }

  const trimmed = input.trim();
  const dataUriMatch = trimmed.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s);
  if (dataUriMatch) {
    return {
      mimeType: dataUriMatch[1],
      data: dataUriMatch[2].replace(/\s+/g, ''),
    };
  }

  return {
    mimeType: fallbackMimeType,
    data: trimmed.replace(/\s+/g, ''),
  };
}
