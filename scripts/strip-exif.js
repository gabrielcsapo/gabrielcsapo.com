import fs from "node:fs";
import fastGlob from "fast-glob";
import sharp from "sharp";

const IMAGE_GLOBS = [
  "posts/**/*.{jpg,jpeg,JPG,JPEG,png,PNG,webp,WEBP}",
  "public/**/*.{jpg,jpeg,JPG,JPEG,png,PNG,webp,WEBP}",
  "src/**/*.{jpg,jpeg,JPG,JPEG,png,PNG,webp,WEBP}",
];

const PNG_STRIP_CHUNKS = new Set(["eXIf", "tEXt", "zTXt", "iTXt", "tIME"]);

function stripPngChunks(buf) {
  let offset = 8;
  const parts = [buf.subarray(0, 8)];
  let changed = false;

  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString("ascii", offset + 4, offset + 8);
    const chunkEnd = offset + 12 + length;
    if (chunkEnd > buf.length) return null;

    if (PNG_STRIP_CHUNKS.has(type)) {
      changed = true;
    } else {
      parts.push(buf.subarray(offset, chunkEnd));
    }
    offset = chunkEnd;
    if (type === "IEND") break;
  }

  return changed ? Buffer.concat(parts) : null;
}

function shouldStripJpegSegment(marker, payload) {
  if (marker === 0xfe) return true; // COM
  if (marker === 0xe1) return true; // APP1: EXIF / XMP
  if (marker === 0xe2) {
    // Keep ICC_PROFILE; strip MPF (Apple gain map / multi-picture metadata) and FlashPix.
    return !payload.subarray(0, 12).equals(Buffer.from("ICC_PROFILE\0"));
  }
  if (marker >= 0xe3 && marker <= 0xef) {
    // Keep APP14 Adobe color transform marker so CMYK/YCCK JPEGs decode accurately.
    if (marker === 0xee && payload.subarray(0, 5).equals(Buffer.from("Adobe"))) return false;
    return true;
  }
  return false;
}

function stripJpegSegments(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;

  const parts = [buf.subarray(0, 2)];
  let offset = 2;
  let changed = false;

  while (offset < buf.length) {
    if (buf[offset] !== 0xff) return null;
    const markerStart = offset;
    while (offset < buf.length && buf[offset] === 0xff) offset++;
    if (offset >= buf.length) return null;

    const marker = buf[offset++];

    if (marker === 0xd9) {
      parts.push(Buffer.from([0xff, 0xd9]));
      if (offset < buf.length) changed = true; // Drop trailing secondary MPF streams after EOI
      break;
    }

    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      parts.push(buf.subarray(markerStart, offset));
      continue;
    }

    if (offset + 2 > buf.length) return null;
    const segLength = buf.readUInt16BE(offset);
    if (segLength < 2 || offset + segLength > buf.length) return null;
    const segEnd = offset + segLength;
    const payload = buf.subarray(offset + 2, segEnd);

    if (shouldStripJpegSegment(marker, payload)) {
      changed = true;
      offset = segEnd;
      continue;
    }

    parts.push(buf.subarray(markerStart, segEnd));
    offset = segEnd;

    if (marker === 0xda) {
      // Entropy-coded scan data runs until an unstuffed non-restart marker.
      const scanStart = offset;
      while (offset < buf.length) {
        if (buf[offset] !== 0xff) {
          offset++;
          continue;
        }
        const ffStart = offset;
        while (offset < buf.length && buf[offset] === 0xff) offset++;
        if (offset >= buf.length) break;
        const next = buf[offset];
        if (next === 0x00 || (next >= 0xd0 && next <= 0xd7)) {
          offset++;
          continue;
        }
        offset = ffStart;
        break;
      }
      parts.push(buf.subarray(scanStart, offset));
    }
  }

  return changed ? Buffer.concat(parts) : null;
}

async function reencodeRotated(buf, format) {
  const pipeline = sharp(buf, { animated: true, limitInputPixels: false })
    .rotate()
    .keepIccProfile();
  if (format === "png") return pipeline.png().toBuffer();
  if (format === "webp") return pipeline.webp({ quality: 90 }).toBuffer();
  return pipeline.jpeg({ quality: 95, mozjpeg: true }).toBuffer();
}

async function cleanImage(file) {
  const buf = fs.readFileSync(file);
  const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8;

  // Fast header check before spinning up sharp on already-clean PNG/JPEG files.
  let candidate = isPng ? stripPngChunks(buf) : isJpeg ? stripJpegSegments(buf) : null;
  let meta = null;

  if (!candidate && !isPng && !isJpeg) {
    meta = await sharp(buf, { animated: true, limitInputPixels: false }).metadata();
    if (!meta.exif && !meta.xmp && !meta.iptc && (!meta.orientation || meta.orientation === 1)) {
      return null;
    }
    candidate = await reencodeRotated(buf, meta.format);
  }

  if (!candidate) return null;

  meta ??= await sharp(buf, { animated: true, limitInputPixels: false }).metadata();
  const expectedWidth = meta.orientation && meta.orientation >= 5 ? meta.height : meta.width;
  const expectedHeight = meta.orientation && meta.orientation >= 5 ? meta.width : meta.height;

  // If EXIF orientation rotated the camera frame, bake the rotation into the pixels first.
  if (meta.orientation && meta.orientation > 1) {
    candidate = await reencodeRotated(buf, meta.format);
  }

  const after = await sharp(candidate, { animated: true, limitInputPixels: false }).metadata();
  if (after.exif || after.xmp || after.iptc) {
    throw new Error(`Metadata remained in ${file}`);
  }
  if (after.width !== expectedWidth || after.height !== expectedHeight) {
    throw new Error(
      `Dimensions changed unexpectedly for ${file}: ${meta.width}x${meta.height} -> ${after.width}x${after.height}`,
    );
  }

  fs.writeFileSync(file, candidate);
  return { file, savedBytes: buf.length - candidate.length };
}

const files = fastGlob.sync(IMAGE_GLOBS).sort();
let cleaned = 0;
let totalSaved = 0;

for (const file of files) {
  const result = await cleanImage(file);
  if (result) {
    cleaned++;
    totalSaved += result.savedBytes;
    console.log(`stripped metadata: ${result.file} (-${result.savedBytes} B)`);
  }
}

if (cleaned > 0) {
  console.log(
    `Stripped metadata from ${cleaned} image${cleaned === 1 ? "" : "s"} (-${(totalSaved / 1024).toFixed(1)} KB).`,
  );
}
