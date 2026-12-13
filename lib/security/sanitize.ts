const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/gi,
  /disregard\s+(all\s+)?(previous|prior|system)\s+instructions?/gi,
  /you\s+are\s+now\s+/gi,
  /act\s+as\s+(a\s+)?(system|developer|admin|jailbreak)/gi,
  /\bsystem\s*prompt\b/gi,
  /<\/?(system|assistant|user|instruction)>/gi,
];

export function sanitizeText(input: unknown, maxLength = 500): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(CONTROL_CHARS_RE, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Strips prompt-injection framing & markdown fences before embedding farmer text into LLM prompts.
 * Note: Farmer inputs must STILL always be placed inside delimited untrusted data blocks in prompts.
 */
export function sanitizePromptInput(input: unknown, maxLength = 600): string {
  let clean = sanitizeText(input, maxLength);
  if (!clean) return '';

  clean = clean.replace(/```+/g, ' ').replace(/"""+/g, ' ');
  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    clean = clean.replace(pattern, '[filtered]');
  }
  return clean.trim();
}

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface ImageValidationResult {
  valid: boolean;
  error?: string;
  mimeType?: 'image/jpeg' | 'image/png' | 'image/webp';
  base64Data?: string;
  byteLength?: number;
}

function matchesMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12) return false;
  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

export function validateImagePayload(
  base64Input: unknown,
  declaredMimeType?: unknown
): ImageValidationResult {
  if (typeof base64Input !== 'string' || base64Input.trim().length === 0) {
    return { valid: false, error: 'Image payload is empty.' };
  }

  let rawBase64 = base64Input.trim();
  let mimeType = typeof declaredMimeType === 'string' ? declaredMimeType.toLowerCase().trim() : '';

  const dataUrlMatch = rawBase64.match(/^data:([^;]+);base64,(.+)$/i);
  if (dataUrlMatch) {
    mimeType = mimeType || dataUrlMatch[1].toLowerCase().trim();
    rawBase64 = dataUrlMatch[2];
  }

  if (mimeType === 'image/jpg') {
    mimeType = 'image/jpeg';
  }

  if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
    return {
      valid: false,
      error: 'Unsupported image format. Upload JPG, PNG, or WebP.',
    };
  }

  const normalizedBase64 = rawBase64.replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/=]+$/.test(normalizedBase64)) {
    return { valid: false, error: 'Malformed base64 image data.' };
  }

  const approxBytes = Math.ceil((normalizedBase64.length * 3) / 4);
  if (approxBytes > MAX_IMAGE_BYTES) {
    return {
      valid: false,
      error: 'Image size exceeds the 5 MB limit.',
    };
  }

  const buffer = Buffer.from(normalizedBase64, 'base64');
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    return { valid: false, error: 'Invalid or oversized image file.' };
  }

  if (!matchesMagicBytes(buffer, mimeType)) {
    return {
      valid: false,
      error: 'Image file header does not match declared JPG/PNG/WebP format.',
    };
  }

  return {
    valid: true,
    mimeType: mimeType as 'image/jpeg' | 'image/png' | 'image/webp',
    base64Data: normalizedBase64,
    byteLength: buffer.length,
  };
}

export function toPublicError(error: unknown, fallbackMessage: string): string {
  if (process.env.NODE_ENV === 'development' && error instanceof Error) {
    return error.message.replace(/(key|token|password|secret)=[^&\s]+/gi, '$1=[REDACTED]');
  }
  return fallbackMessage;
}

export function logApiEvent(
  level: 'info' | 'warn' | 'error',
  route: string,
  message: string,
  meta?: Record<string, string | number | boolean | undefined>
): void {
  const payload = {
    ts: new Date().toISOString(),
    level,
    route,
    message,
    ...(meta || {}),
  };
  const serialized = JSON.stringify(payload);
  if (level === 'error') {
    console.error(serialized);
  } else if (level === 'warn') {
    console.warn(serialized);
  } else {
    console.info(serialized);
  }
}
