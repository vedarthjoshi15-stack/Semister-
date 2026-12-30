import { copyFileSync, mkdirSync } from "node:fs";
mkdirSync("public/readers", { recursive: true });
for (const src of [
  "pdfjs-dist/build/pdf.worker.min.mjs",
  "tesseract.js/dist/worker.min.js",
  "tesseract.js-core/tesseract-core-lstm.wasm.js",
  "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
]) {
  copyFileSync("node_modules/" + src, "public/readers/" + src.split("/").pop());
}
