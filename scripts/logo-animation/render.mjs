import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import { loadParts } from "./parts.mjs";
import { FPS, FRAMES, visual2 } from "./visual2.mjs";

/**
 * Durée (ms) pendant laquelle la dernière image est prolongée en fin de vidéo.
 * À garder à 0 sauf demande explicite (Instagram / TikTok peuvent refuser
 * une vidéo de moins de 3 s).
 */
export const HOLD_MS = 0;

/** Racine du projet : scripts/logo-animation/render.mjs → ../.. */
const PROJECT_ROOT = fileURLToPath(new URL("../../", import.meta.url));

/** La vidéo à produire. */
const JOB = { name: "visual-2.mp4", visual: visual2, frames: FRAMES };

/** Dossier de sortie, relatif à la racine du projet (/out/ est ignoré par git). */
const OUTPUT_DIR = "out/logo-animation";

/**
 * Produit une vidéo : écrit chaque image en PNG dans un dossier temporaire,
 * encode le MP4 avec ffmpeg (sans piste audio), puis supprime ce dossier.
 * @param {{ name: string, visual: (t: number, parts: object[]) => string, frames: number }} job
 * @param {object[]} parts pièces du logo
 * @returns {Promise<void>}
 */
async function renderJob(job, parts) {
  const workDir = await mkdtemp(join(tmpdir(), "logo-animation-"));
  try {
    // HOLD_MS : images supplémentaires obtenues en prolongeant la dernière image.
    const extraFrames = Math.round((HOLD_MS * FPS) / 1000);
    const totalFrames = job.frames + extraFrames;

    for (let i = 0; i < totalFrames; i += 1) {
      const frameIndex = Math.min(i, job.frames - 1);
      const t = (frameIndex * 1000) / FPS;
      const svg = job.visual(t, parts);
      const png = await sharp(Buffer.from(svg)).png().toBuffer();
      await writeFile(join(workDir, `frame_${String(i).padStart(4, "0")}.png`), png);
    }

    const outputPath = join(PROJECT_ROOT, OUTPUT_DIR, job.name);
    await mkdir(dirname(outputPath), { recursive: true });

    const result = spawnSync(
      "ffmpeg",
      [
        "-y",
        "-framerate",
        String(FPS),
        "-i",
        "frame_%04d.png",
        "-c:v",
        "libx264",
        "-preset",
        "slow",
        "-crf",
        "18",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        "-an",
        outputPath,
      ],
      { cwd: workDir, stdio: ["ignore", "ignore", "pipe"], encoding: "utf8" },
    );

    if (result.error) {
      throw new Error(
        `ffmpeg est introuvable ou n'a pas pu être lancé (${result.error.message}). ` +
          "Installe-le avec : sudo apt install ffmpeg",
      );
    }
    if (result.status !== 0) {
      throw new Error(`ffmpeg a échoué (code ${result.status}) :\n${result.stderr}`);
    }

    console.log(
      `OK ${OUTPUT_DIR}/${job.name} — ${totalFrames} images, ` +
        `${(totalFrames / FPS).toFixed(3)} s`,
    );
  } finally {
    // Supprime uniquement le dossier temporaire créé pour cette vidéo.
    await rm(workDir, { recursive: true, force: true });
  }
}

/** Point d'entrée : charge les pièces puis rend la vidéo. */
async function main() {
  const parts = await loadParts();
  await renderJob(JOB, parts);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
