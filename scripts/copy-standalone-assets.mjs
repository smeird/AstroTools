import { cp, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const distDir = process.env.ASTROTOOLS_NEXT_DIST_DIR?.trim() || ".next";
if (!/^\.next(?:-[a-z0-9-]+)?$/.test(distDir)) {
  throw new Error(
    "ASTROTOOLS_NEXT_DIST_DIR must be .next or a .next-* directory name",
  );
}

const copies = [
  [resolve("public"), resolve(distDir, "standalone/public")],
  [
    resolve(distDir, "static"),
    resolve(distDir, "standalone", distDir, "static"),
  ],
];

for (const [source, destination] of copies) {
  await rm(destination, { force: true, recursive: true });
  await mkdir(dirname(destination), { recursive: true });
  await cp(source, destination, { recursive: true });
}

// Only ship public assets and the compiled client chunks. Building the list
// after compilation also includes code that loads on the first interaction.
const publicDir = resolve(distDir, "standalone/public");
const clientFiles = (
  await readdir(resolve(distDir, "static"), { recursive: true })
)
  .filter((path) => /\.(?:js|css|woff2?|wasm|png|svg|webp)$/.test(path))
  .map((path) => "/_next/static/" + path);
const targets = (await readdir(resolve(publicDir, "targets")))
  .filter((path) => path.endsWith(".svg"))
  .map((path) => "/targets/" + path);
await writeFile(
  resolve(publicDir, "offline-assets.json"),
  JSON.stringify([
    ...clientFiles,
    ...targets,
    "/observatory.svg",
    "/astrotools-192.png",
    "/astrotools-512.png",
    "/manifest.webmanifest",
    "/icon.svg",
  ]),
);
