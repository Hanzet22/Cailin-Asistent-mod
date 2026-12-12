/**

   * WhatsApp bot Cailin Assistant using baileys (@wishkeysocket/baileys)
   * Type plugins  | Modules ESM
   * Creator Mommy kyu
   * Follow https://whatsapp.com/channel/0029Vb7gcbuLdQelWzrTzD3D
   * Follow https://whatsapp.com/channel/0029VbCsmdMC1Fu6NbIaaY2T

   ** Dilarang menjual   script ini.*

   ** [ID] - Baca file README.md untuk melihat panduan!
   ** [ENG] -  Read the README.md file to see the guide!

   ** Copyright (©) Mommy kyu 2026 **

**/

import fs from "fs";
import { tmpdir } from "os";
import crypto from "crypto";
import { execFile } from "child_process";
import webp from "node-webpmux";
import path from "path";

// ffmpeg conversion is done by spawning the real `ffmpeg` binary directly.
// The previous implementation used the `fluent-ffmpeg` wrapper package,
// which has been deprecated ("Package no longer supported") on npm.
// `ffmpeg` itself (the CLI) is still a required system dependency.

const FFMPEG_TIMEOUT_MS = 120_000;

// Shared output args for animated webp stickers.
const WEBP_OUTPUT_ARGS = [
  "-vcodec",
  "libwebp",
  "-vf",
  "scale=320:320:force_original_aspect_ratio=decrease,fps=15,pad=320:320:-1:-1:color=white@0.0,split [a][b];[a]palettegen=reserve_transparent=on:transparency_color=ffffff[p];[b][p]paletteuse",
  "-f",
  "webp",
];

/**
 * Spawn the ffmpeg CLI and wait for it to finish writing `tmpFileOut`.
 * @param {string} tmpFileIn
 * @param {string} tmpFileOut
 * @param {string[]} [extraArgs] additional output options (e.g. for video)
 */
function runFfmpeg(tmpFileIn, tmpFileOut, extraArgs = []) {
  return new Promise((resolve, reject) => {
    const args = ["-y", "-i", tmpFileIn, ...WEBP_OUTPUT_ARGS, ...extraArgs, tmpFileOut];
    execFile(
      "ffmpeg",
      args,
      {
        timeout: FFMPEG_TIMEOUT_MS,
        killSignal: "SIGKILL",
        // ffmpeg can be chatty on stderr; give the buffer headroom so the
        // process never fails with "maxBuffer exceeded".
        maxBuffer: 10 * 1024 * 1024,
        windowsHide: true,
      },
      (err) => {
        if (err) {
          err.message = `ffmpeg failed (${err.code || err.signal || "unknown"}): ${err.message}`;
          reject(err);
        } else {
          resolve(true);
        }
      },
    );
  });
}

async function imageToWebp(media) {
  const tmpFileOut = path.join(
    tmpdir(),
    `${crypto.randomBytes(6).readUIntLE(0, 6).toString(36)}.webp`,
  );
  const tmpFileIn = path.join(
    tmpdir(),
    `${crypto.randomBytes(6).readUIntLE(0, 6).toString(36)}.jpg`,
  );

  fs.writeFileSync(tmpFileIn, media);

  await runFfmpeg(tmpFileIn, tmpFileOut);

  const buff = fs.readFileSync(tmpFileOut);
  fs.unlinkSync(tmpFileOut);
  fs.unlinkSync(tmpFileIn);
  return buff;
}

async function videoToWebp(media) {
  const tmpFileOut = path.join(
    tmpdir(),
    `${crypto.randomBytes(6).readUIntLE(0, 6).toString(36)}.webp`,
  );
  const tmpFileIn = path.join(
    tmpdir(),
    `${crypto.randomBytes(6).readUIntLE(0, 6).toString(36)}.mp4`,
  );

  fs.writeFileSync(tmpFileIn, media);

  await runFfmpeg(tmpFileIn, tmpFileOut, [
    "-loop",
    "0",
    "-ss",
    "00:00:00",
    "-t",
    "00:00:05",
    "-preset",
    "default",
    "-an",
    "-vsync",
    "0",
  ]);

  const buff = fs.readFileSync(tmpFileOut);
  fs.unlinkSync(tmpFileOut);
  fs.unlinkSync(tmpFileIn);
  return buff;
}

async function writeExifImg(media, metadata, converted) {
  let wMedia = converted ? media : await imageToWebp(media);
  const tmpFileIn = path.join(
    tmpdir(),
    `${crypto.randomBytes(6).readUIntLE(0, 6).toString(36)}.webp`,
  );
  const tmpFileOut = path.join(
    tmpdir(),
    `${crypto.randomBytes(6).readUIntLE(0, 6).toString(36)}.webp`,
  );
  fs.writeFileSync(tmpFileIn, wMedia);

  if (metadata.packname || metadata.author) {
    const img = new webp.Image();
    const json = {
      "sticker-pack-id": `@kyubot`,
      "sticker-pack-name": metadata.packname,
      "sticker-pack-publisher": metadata.author,
      emojis: metadata.categories ? metadata.categories : [""],
    };
    const exifAttr = Buffer.from([
      0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57,
      0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00,
    ]);
    const jsonBuff = Buffer.from(JSON.stringify(json), "utf-8");
    const exif = Buffer.concat([exifAttr, jsonBuff]);
    exif.writeUIntLE(jsonBuff.length, 14, 4);
    await img.load(tmpFileIn);
    fs.unlinkSync(tmpFileIn);
    img.exif = exif;
    await img.save(tmpFileOut);

    const outputBuffer = fs.readFileSync(tmpFileOut);
    fs.unlinkSync(tmpFileOut);
    return outputBuffer;
  }

  return wMedia;
}

async function writeExifVid(media, metadata, converted) {
  let wMedia = converted ? media : await videoToWebp(media);
  const tmpFileIn = path.join(
    tmpdir(),
    `${crypto.randomBytes(6).readUIntLE(0, 6).toString(36)}.webp`,
  );
  const tmpFileOut = path.join(
    tmpdir(),
    `${crypto.randomBytes(6).readUIntLE(0, 6).toString(36)}.webp`,
  );
  fs.writeFileSync(tmpFileIn, wMedia);

  if (metadata.packname || metadata.author) {
    const img = new webp.Image();
    const json = {
      "sticker-pack-id": `@kyubot`,
      "sticker-pack-name": metadata.packname,
      "sticker-pack-publisher": metadata.author,
      emojis: metadata.categories ? metadata.categories : [""],
    };
    const exifAttr = Buffer.from([
      0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57,
      0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00,
    ]);
    const jsonBuff = Buffer.from(JSON.stringify(json), "utf-8");
    const exif = Buffer.concat([exifAttr, jsonBuff]);
    exif.writeUIntLE(jsonBuff.length, 14, 4);
    await img.load(tmpFileIn);
    fs.unlinkSync(tmpFileIn);
    img.exif = exif;
    await img.save(tmpFileOut);

    const outputBuffer = fs.readFileSync(tmpFileOut);
    fs.unlinkSync(tmpFileOut);
    return outputBuffer;
  }

  return wMedia;
}

async function convert({ url, from, to }) {
  try {
    console.log("Convert function called but api.xterm is not defined");
    return { status: false, error: "API not configured" };
  } catch (error) {
    console.error(`convert ${from} to ${to} Error:`, error.message);
    return { status: false, error: error.message };
  }
}

export { writeExifImg, writeExifVid, convert };
