#!/usr/bin/env bun
/**
 * Gets gallery photos ready to publish. Everything a photo carries beyond its
 * pixels (location, camera, owner, editing history) is removed, and the one
 * thing kept, when it was taken, moves into the file name:
 *
 *   src/assets/gallery/nature/IMG_4821.jpg  →  2019-08-14_17-42-10.jpg
 *
 * The date and time come from the camera's record; a photo without one can
 * be named that way by hand. The file is rewritten in place (the original,
 * with its metadata, is gone), turned upright first if the camera recorded it
 * sideways.
 *
 *   bun run photos             clean every photo in the gallery
 *   bun run photos --check     only report photos that still need cleaning
 *   bun run photos --stage a b clean the given files and stage the result
 *                              (the pre-commit hook does this)
 */
/* oxlint-disable no-await-in-loop -- one photo at a time, so renames can't collide */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import exifr from "exifr";
import sharp from "sharp";

const ROOT = "src/assets/gallery";
const IMAGE = /\.(jpe?g|png|webp)$/i;
/** A cleaned photo's name: its date and time, plus a counter if two share a second. */
export const STAMPED =
  /^(\d{4})-(\d{2})-(\d{2})_(\d{2})-(\d{2})-(\d{2})(?:_(\d+))?\.(jpg|png|webp)$/;

const args = process.argv.slice(2);
const check = args.includes("--check");
const stage = args.includes("--stage");

const given = args.filter((arg) => !arg.startsWith("--"));
const everything = async () => {
  const found = await readdir(ROOT, { recursive: true });
  return found.map((file) => path.join(ROOT, file));
};
const files = (given.length > 0 ? given : await everything()).filter(
  (file) => IMAGE.test(file) && existsSync(file)
);

/** "2019:08:14 17:42:10" (as cameras write it) → "2019-08-14_17-42-10". */
const fromCamera = (value: unknown) => {
  const match =
    typeof value === "string"
      ? /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/.exec(value)
      : null;
  if (!match) {
    return null;
  }
  const [, y, mo, d, h, mi, s] = match;
  return `${y}-${mo}-${d}_${h}-${mi}-${s}`;
};

const takenAt = async (file: string, bytes: Buffer) => {
  if (STAMPED.test(path.basename(file))) {
    return path.basename(file).replace(/(?:_\d+)?\.\w+$/, "");
  }
  try {
    // oxlint-disable-next-line import/no-named-as-default-member
    const exif = await exifr.parse(bytes, {
      pick: ["DateTimeOriginal", "CreateDate"],
      reviveValues: false,
    });
    return fromCamera(exif?.DateTimeOriginal) ?? fromCamera(exif?.CreateDate);
  } catch {
    return null;
  }
};

/** Anything beyond the pixels: camera data, XMP, IPTC, colour profile, rotation flag. */
const carriesMetadata = async (bytes: Buffer) => {
  const meta = await sharp(bytes).metadata();
  return Boolean(
    meta.exif ||
    meta.xmp ||
    meta.iptc ||
    meta.icc ||
    meta.tifftagPhotoshop ||
    (meta.orientation ?? 1) !== 1
  );
};

const problems: string[] = [];
const changed: string[] = [];

for (const file of files) {
  const bytes = await readFile(file);
  const stamp = await takenAt(file, bytes);
  if (!stamp) {
    problems.push(
      `${file}: no date and time in the camera's record. Rename it to YYYY-MM-DD_HH-MM-SS${path.extname(file).toLowerCase()}`
    );
    continue;
  }
  const dirty = await carriesMetadata(bytes);
  const stamped = STAMPED.test(path.basename(file));
  if (!dirty && stamped) {
    continue;
  }
  if (check) {
    problems.push(
      `${file}: ${dirty ? "still carries metadata" : "not named by its date and time"}`
    );
    continue;
  }

  const { format: kind } = await sharp(bytes).metadata();
  // Upright, then re-encoded: sharp writes no metadata unless asked to.
  let image = sharp(bytes).rotate();
  let ext = "jpg";
  if (kind === "png") {
    image = image.png({ compressionLevel: 9 });
    ext = "png";
  } else if (kind === "webp") {
    image = image.webp({ quality: 92 });
    ext = "webp";
  } else {
    image = image.jpeg({ quality: 92, mozjpeg: true });
  }
  const clean = await image.toBuffer();

  let target = path.join(path.dirname(file), `${stamp}.${ext}`);
  for (let n = 2; target !== file && existsSync(target); n += 1) {
    target = path.join(path.dirname(file), `${stamp}_${n}.${ext}`);
  }
  await writeFile(target, clean);
  if (target !== file) {
    await rm(file);
  }
  if (await carriesMetadata(clean)) {
    problems.push(`${target}: metadata survived cleaning`);
  }
  changed.push(file, target);
  console.log(
    `cleaned  ${file}${target === file ? "" : `  →  ${path.basename(target)}`}`
  );
}

if (stage && changed.length > 0) {
  // Stage the cleaned files, and the removal of any original that was renamed.
  spawnSync("git", ["add", "-A", "--", ...new Set(changed)], {
    stdio: "inherit",
  });
}

if (problems.length > 0) {
  console.error(`\n${problems.join("\n")}`);
  process.exit(1);
}
if (changed.length === 0) {
  console.log(`All ${files.length} photos are clean.`);
}
