import crypto from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { normalizePath } from "vite";

const ANIMATED_QUERY = "?animated";
const VIDEO_QUERY = "?video";
const WIDTHS = [400, 640, 800];
const MIN_STEP = 96;
const CACHE_DIR = "./node_modules/.cache/imagetools";
const MP4_CONTAINERS = new Set(["moov", "trak", "mdia", "minf", "stbl", "edts"]);

function chooseWidths(intrinsicWidth) {
  const max = Math.min(intrinsicWidth, WIDTHS.at(-1));
  const picked = WIDTHS.filter((w) => w < max - MIN_STEP);
  picked.push(max);
  return picked;
}

// Reads intrinsic display width & height from an ISO BMFF / MP4 `tkhd` atom with no external binary.
function readMp4Dimensions(buf, start = 0, end = buf.length) {
  let off = start;
  while (off + 8 <= end) {
    let size = buf.readUInt32BE(off);
    const type = buf.toString("ascii", off + 4, off + 8);
    let header = 8;
    if (size === 1) {
      if (off + 16 > end) break;
      size = Number(buf.readBigUInt64BE(off + 8));
      header = 16;
    } else if (size === 0) {
      size = end - off;
    }
    if (size < header || off + size > end) break;
    if (type === "tkhd") {
      const ver = buf[off + header];
      const wOff = off + header + (ver === 1 ? 88 : 76);
      const hOff = off + header + (ver === 1 ? 92 : 80);
      if (hOff + 4 <= off + size) {
        const w = Math.round(buf.readUInt32BE(wOff) / 65536);
        const h = Math.round(buf.readUInt32BE(hOff) / 65536);
        if (w > 0 && h > 0) return { w, h };
      }
    } else if (MP4_CONTAINERS.has(type)) {
      const found = readMp4Dimensions(buf, off + header, off + size);
      if (found) return found;
    }
    off += size;
  }
  return { w: 680, h: 450 };
}

// Emits compact looping MP4 videos (`?video`) with intrinsic dimensions, and converts any
// raw GIF / animated WebP (`?animated`) into responsive animated WebP tiers automatically.
export function animatedImages() {
  let viteConfig;
  let basePath = "/@animated/";
  const served = new Map();

  fs.mkdirSync(CACHE_DIR, { recursive: true });

  return {
    name: "vite-plugin-animated-images",
    enforce: "pre",
    configResolved(cfg) {
      viteConfig = cfg;
      basePath = (cfg.base?.replace(/\/$/, "") || "") + "/@animated/";
    },
    resolveId(id, importer) {
      const query = id.endsWith(VIDEO_QUERY)
        ? VIDEO_QUERY
        : id.endsWith(ANIMATED_QUERY)
          ? ANIMATED_QUERY
          : null;
      if (!query) return null;
      const rawPath = id.slice(0, -query.length);
      const resolved =
        path.isAbsolute(rawPath) || !importer
          ? rawPath
          : path.resolve(path.dirname(importer), rawPath);
      return resolved + query;
    },
    async load(id) {
      if (id.endsWith(VIDEO_QUERY)) {
        const filePath = id.slice(0, -VIDEO_QUERY.length);
        const source = await fsp.readFile(filePath);
        const { w, h } = readMp4Dimensions(source);

        let urlExpr;
        if (viteConfig.command === "serve") {
          const key =
            crypto.createHash("sha1").update(filePath).digest("hex").slice(0, 12) + ".mp4";
          served.set(key, { buffer: source, type: "video/mp4" });
          urlExpr = JSON.stringify(basePath + key);
        } else {
          const handle = this.emitFile({
            type: "asset",
            name: path.basename(filePath),
            source,
            originalFileName: normalizePath(path.relative(viteConfig.root, filePath)),
          });
          urlExpr = `"__VITE_ASSET__${handle}__"`;
        }

        return `export default { video: ${urlExpr}, w: ${w}, h: ${h} };\n`;
      }

      if (!id.endsWith(ANIMATED_QUERY)) return null;
      const filePath = id.slice(0, -ANIMATED_QUERY.length);
      const source = await fsp.readFile(filePath);
      const meta = await sharp(source, { animated: true, limitInputPixels: false }).metadata();

      const intrinsicWidth = meta.width || WIDTHS.at(-1);
      const intrinsicHeight = meta.pageHeight || meta.height || WIDTHS.at(-1);
      const targetWidths = chooseWidths(intrinsicWidth);
      const baseName = path.basename(filePath, path.extname(filePath));
      const relOriginal = normalizePath(path.relative(viteConfig.root, filePath));

      const variants = await Promise.all(
        targetWidths.map(async (targetWidth) => {
          const isPassthrough = meta.format === "webp" && targetWidth === intrinsicWidth;
          let buffer = source;
          let width = intrinsicWidth;
          let height = intrinsicHeight;

          if (!isPassthrough) {
            const digest = crypto
              .createHash("sha1")
              .update(source)
              .update(`w=${targetWidth};q=70`)
              .digest("hex");
            const cacheFile = path.join(CACHE_DIR, `animated-${digest}.webp`);

            if (fs.existsSync(cacheFile)) {
              buffer = await fsp.readFile(cacheFile);
            } else {
              buffer = await sharp(source, { animated: true, limitInputPixels: false })
                .resize({ width: targetWidth, withoutEnlargement: true })
                .webp({ quality: 70, effort: 4, loop: 0, mixed: true })
                .toBuffer();
              await fsp.writeFile(cacheFile, buffer);
            }

            const outMeta = await sharp(buffer, {
              animated: true,
              limitInputPixels: false,
            }).metadata();
            width = outMeta.width || targetWidth;
            height =
              outMeta.pageHeight ||
              outMeta.height ||
              Math.round(intrinsicHeight * (width / intrinsicWidth));
          }

          let urlExpr;
          if (viteConfig.command === "serve") {
            const key =
              crypto.createHash("sha1").update(`${filePath}:${width}`).digest("hex").slice(0, 12) +
              ".webp";
            served.set(key, { buffer, type: "image/webp" });
            urlExpr = JSON.stringify(basePath + key);
          } else {
            const handle = this.emitFile({
              type: "asset",
              name: `${baseName}.webp`,
              source: buffer,
              originalFileName: relOriginal,
            });
            urlExpr = `"__VITE_ASSET__${handle}__"`;
          }

          return { width, height, urlExpr };
        }),
      );

      const largest = variants.at(-1);
      const srcSetExpr =
        variants.length > 1
          ? `[${variants.map((v) => `${v.urlExpr} + " ${v.width}w"`).join(", ")}].join(", ")`
          : `${largest.urlExpr} + " ${largest.width}w"`;

      return [
        `const fallback = ${largest.urlExpr};`,
        `const webp = ${srcSetExpr};`,
        `export default { img: { src: fallback, w: ${largest.width}, h: ${largest.height} }, sources: { webp } };`,
      ].join("\n");
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith(basePath)) return next();
        const key = req.url.slice(basePath.length).split("?")[0];
        const entry = served.get(key);
        if (!entry) return next();
        res.setHeader("Content-Type", entry.type);
        res.setHeader("Cache-Control", "no-cache");
        res.end(entry.buffer);
      });
    },
  };
}
