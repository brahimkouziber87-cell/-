/**
 * Zero-dependency PKZIP archive builder (STORE method + CRC32 + UTF-8 filename flag).
 * Produces standard .zip packages compatible with Overleaf ("Upload Project"),
 * Windows Explorer, macOS Finder, and Linux unzip, with 100% offline support.
 */

export interface ZipEntryInput {
  /** Path inside archive using forward slashes, e.g. "cahier_textes/main.tex" */
  path: string;
  /** UTF-8 string content or raw binary bytes */
  content: string | Uint8Array;
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function getDosDateTime(date = new Date()): { dosTime: number; dosDate: number } {
  const year = Math.max(1980, Math.min(2107, date.getFullYear()));
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = Math.floor(date.getSeconds() / 2);
  const dosTime = (hours << 11) | (minutes << 5) | seconds;
  const dosDate = ((year - 1980) << 9) | (month << 5) | day;
  return { dosTime, dosDate };
}

function sanitizeZipPath(rawPath: string): string {
  return rawPath
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .replace(/\/+/g, '/')
    .replace(/\.\.\//g, '');
}

/**
 * Decodes a safe data URL (e.g. "data:image/png;base64,..." or "data:image/jpeg;base64,...")
 * into raw bytes + detected file extension, or returns null if invalid.
 */
export function decodeBase64DataUrl(
  dataUrl: string | undefined
): { bytes: Uint8Array; ext: 'png' | 'jpg' } | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg);base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) return null;
  try {
    const ext: 'png' | 'jpg' = match[1].toLowerCase() === 'png' ? 'png' : 'jpg';
    const cleanB64 = match[2].replace(/\s+/g, '');
    const binary = atob(cleanB64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.length > 0 ? { bytes, ext } : null;
  } catch {
    return null;
  }
}

export function buildZipArchive(entries: ZipEntryInput[]): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const { dosTime, dosDate } = getDosDateTime();

  const prepared: Array<{
    nameBytes: Uint8Array;
    dataBytes: Uint8Array;
    crc: number;
    offset: number;
  }> = [];

  let localTotalSize = 0;
  let centralTotalSize = 0;
  const seenPaths = new Set<string>();

  for (const entry of entries) {
    const normalizedPath = sanitizeZipPath(entry.path);
    if (!normalizedPath || seenPaths.has(normalizedPath)) continue;
    seenPaths.add(normalizedPath);
    const nameBytes = encoder.encode(normalizedPath);
    const dataBytes =
      typeof entry.content === 'string' ? encoder.encode(entry.content) : entry.content;
    const crc = crc32(dataBytes);
    prepared.push({
      nameBytes,
      dataBytes,
      crc,
      offset: localTotalSize,
    });
    localTotalSize += 30 + nameBytes.length + dataBytes.length;
    centralTotalSize += 46 + nameBytes.length;
  }

  const totalSize = localTotalSize + centralTotalSize + 22;
  const buffer = new ArrayBuffer(totalSize);
  const out = new Uint8Array(buffer);
  const view = new DataView(buffer);

  let ptr = 0;

  // 1. Local file headers + file payloads
  for (const item of prepared) {
    view.setUint32(ptr, 0x04034b50, true); // Local file header signature
    view.setUint16(ptr + 4, 20, true); // Version needed to extract (2.0)
    view.setUint16(ptr + 6, 0x0800, true); // General purpose bit flag: UTF-8 (bit 11)
    view.setUint16(ptr + 8, 0, true); // Compression method: 0 (STORE)
    view.setUint16(ptr + 10, dosTime, true);
    view.setUint16(ptr + 12, dosDate, true);
    view.setUint32(ptr + 14, item.crc, true);
    view.setUint32(ptr + 18, item.dataBytes.length, true); // Compressed size
    view.setUint32(ptr + 22, item.dataBytes.length, true); // Uncompressed size
    view.setUint16(ptr + 26, item.nameBytes.length, true);
    view.setUint16(ptr + 28, 0, true); // Extra field length
    ptr += 30;
    out.set(item.nameBytes, ptr);
    ptr += item.nameBytes.length;
    out.set(item.dataBytes, ptr);
    ptr += item.dataBytes.length;
  }

  const centralDirOffset = ptr;

  // 2. Central directory file headers
  for (const item of prepared) {
    view.setUint32(ptr, 0x02014b50, true); // Central directory header signature
    view.setUint16(ptr + 4, 20, true); // Version made by
    view.setUint16(ptr + 6, 20, true); // Version needed
    view.setUint16(ptr + 8, 0x0800, true); // UTF-8 flag
    view.setUint16(ptr + 10, 0, true); // STORE
    view.setUint16(ptr + 12, dosTime, true);
    view.setUint16(ptr + 14, dosDate, true);
    view.setUint32(ptr + 16, item.crc, true);
    view.setUint32(ptr + 20, item.dataBytes.length, true);
    view.setUint32(ptr + 24, item.dataBytes.length, true);
    view.setUint16(ptr + 28, item.nameBytes.length, true);
    view.setUint16(ptr + 30, 0, true); // Extra length
    view.setUint16(ptr + 32, 0, true); // Comment length
    view.setUint16(ptr + 34, 0, true); // Disk number start
    view.setUint16(ptr + 36, 0, true); // Internal attributes
    view.setUint32(ptr + 38, 0, true); // External attributes
    view.setUint32(ptr + 42, item.offset, true); // Relative offset of local header
    ptr += 46;
    out.set(item.nameBytes, ptr);
    ptr += item.nameBytes.length;
  }

  // 3. End of central directory record (EOCD)
  view.setUint32(ptr, 0x06054b50, true);
  view.setUint16(ptr + 4, 0, true); // Number of this disk
  view.setUint16(ptr + 6, 0, true); // Disk where central directory starts
  view.setUint16(ptr + 8, prepared.length, true); // Entries on this disk
  view.setUint16(ptr + 10, prepared.length, true); // Total entries
  view.setUint32(ptr + 12, centralTotalSize, true); // Size of central directory
  view.setUint32(ptr + 16, centralDirOffset, true); // Offset of central directory
  view.setUint16(ptr + 20, 0, true); // ZIP comment length

  return out;
}
