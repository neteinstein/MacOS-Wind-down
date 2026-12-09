// Renders index.html in headless Chromium, one frame at a time. Needs Playwright and ffmpeg.
//   node render.mjs stills <dir> <t1> <t2> ...    PNG stills at those times (seconds)
//   node render.mjs video <out.mp4> <posterT>    every frame piped into ffmpeg; frame 0 is the poster
// The video in docs/video was rendered with posterT 4.8, then muxed with music.py's audio.wav.
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require("playwright"); } catch { playwright = createRequire("/opt/node-tools/")("playwright"); }
const { chromium } = playwright;

const here = path.dirname(fileURLToPath(import.meta.url));
const FPS = 30;
const [mode, out, ...rest] = process.argv.slice(2);

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
const page = await context.newPage();
page.on("console", (m) => console.log("[page]", m.text()));
page.on("pageerror", (e) => console.error("[page error]", e));
await page.goto("file://" + path.join(here, "index.html"));
await page.evaluate(() => window.ready);

const frameAt = async (t) => {
  await page.evaluate((t) => window.renderAt(t), t);
  return page.screenshot({ type: "png", animations: "disabled" });
};

if (mode === "stills") {
  mkdirSync(out, { recursive: true });
  for (const s of rest) {
    const t = Number(s);
    writeFileSync(path.join(out, `t${t.toFixed(3)}.png`), await frameAt(t));
  }
} else if (mode === "video") {
  const posterT = Number(rest[0]);
  const duration = await page.evaluate(() => window.DURATION);
  const frames = Math.round(duration * FPS);
  const ff = spawn("ffmpeg", [
    "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "png", "-i", "-",
    "-vf", "format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-tune", "film",
    "-r", String(FPS), "-movflags", "+faststart", out,
  ], { stdio: ["pipe", "inherit", "inherit"] });
  const started = Date.now();
  for (let i = 0; i < frames; i++) {
    const buf = await frameAt(i === 0 ? posterT : i / FPS);
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
    if (i % 80 === 0) console.log(`frame ${i}/${frames} ${((Date.now() - started) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on("close", r));
  console.log(`done: ${frames} frames`);
}
await browser.close();
