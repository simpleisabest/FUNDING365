import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

/**
 * 지원금365 아이콘 생성.
 *
 * 원본은 대표님이 제작한 공식 브랜드 이미지(바깥 배경이 투명한 1254×1254 PNG).
 * 임의로 다시 그리지 않고, 여백만 정리해 크기별로 리사이즈한다.
 *
 * 입력:  public/brand-source.png (공식 원본, 1254×1254 투명 PNG)
 * 출력:  public/favicon.ico (16/32/48), public/icon-192.png, public/icon-512.png,
 *        public/brand-logo.png (256, 헤더용), public/apple-touch-icon.png (180, 불투명 배경)
 *
 * 실행: npm run icons
 */

const root = fileURLToPath(new URL("../", import.meta.url));
const publicDirectory = path.join(root, "public");
const sourcePath = path.join(publicDirectory, "brand-source.png");

await mkdir(publicDirectory, { recursive: true });

async function loadSource() {
  try {
    await stat(sourcePath);
    return readFile(sourcePath);
  } catch {
    // 원본이 아직 없으면 대표님이 보내주신 원본에서 만든다.
    const fallback = "/workspace/downloads/f365-proto-img-1.png";
    return readFile(fallback);
  }
}

const source = await loadSource();

/** 스쿼클 바깥의 투명 여백을 잘라 정사각형으로 만든다. */
const trimmed = await sharp(source)
  .trim({ threshold: 1 })
  .png()
  .toBuffer({ resolveWithObject: true });

const side = Math.max(trimmed.info.width, trimmed.info.height);
const padding = Math.round(side * 0.02);
const canvas = side + padding * 2;

const square = await sharp(trimmed.data)
  .resize(side, side, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .extend({
    top: padding,
    bottom: padding,
    left: padding,
    right: padding,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  })
  .png({ compressionLevel: 9 })
  .toBuffer();

async function png(size, { flatten = false } = {}) {
  let pipeline = sharp(square).resize(size, size, {
    fit: "contain",
    background: { r: 0, g: 0, b: 0, alpha: 0 },
    kernel: "lanczos3",
  });
  if (flatten) {
    pipeline = pipeline.flatten({ background: "#f2f4f6" });
  }
  return pipeline.png({ compressionLevel: 9 }).toBuffer();
}

await writeFile(path.join(publicDirectory, "brand-logo.png"), await png(256));
await writeFile(path.join(publicDirectory, "icon-512.png"), await png(512));
await writeFile(path.join(publicDirectory, "icon-192.png"), await png(192));
await writeFile(path.join(publicDirectory, "apple-touch-icon.png"), await png(180, { flatten: true }));

// ICO: 16/32/48 PNG 엔트리. 요즘 브라우저와 Windows가 모두 읽는다.
const icoSizes = [16, 32, 48];
const images = new Map();
for (const size of icoSizes) images.set(size, await png(size));

const directory = Buffer.alloc(6 + icoSizes.length * 16);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(icoSizes.length, 4);
let imageOffset = directory.length;
icoSizes.forEach((size, index) => {
  const offset = 6 + index * 16;
  const image = images.get(size);
  directory.writeUInt8(size, offset);
  directory.writeUInt8(size, offset + 1);
  directory.writeUInt16LE(1, offset + 4);
  directory.writeUInt16LE(32, offset + 6);
  directory.writeUInt32LE(image.length, offset + 8);
  directory.writeUInt32LE(imageOffset, offset + 12);
  imageOffset += image.length;
});

await writeFile(
  path.join(publicDirectory, "favicon.ico"),
  Buffer.concat([directory, ...icoSizes.map((size) => images.get(size))]),
);

console.log(
  `icons: brand-logo(256) icon-512 icon-192 apple(180) favicon(16/32/48) — source ${trimmed.info.width}×${trimmed.info.height}`,
);
console.log(`square ${side}px, canvas ${canvas}px`);
