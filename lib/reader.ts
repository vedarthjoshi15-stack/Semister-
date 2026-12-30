import { parseSchedule } from "./schedule";
type Token = { x: number; y: number; w: number; h: number; text: string };
export function arrange(tokens: Token[]) {
  const lines: { y: number; tokens: Token[] }[] = [];
  for (const t of tokens.sort((a, b) => a.y - b.y)) {
    const prev = lines.at(-1);
    if (prev && Math.abs(t.y - prev.y) < Math.max(t.h * 0.65, 2))
      prev.tokens.push(t);
    else lines.push({ y: t.y, tokens: [t] });
  }
  // Use column positions when a PDF or OCR row has empty periods.
  let columns: number[] = [];
  return lines
    .map((l) => {
      const tokens = l.tokens.sort((a, b) => a.x - b.x);
      const parts = tokens.map((t, i, a) => {
        const prev = a[i - 1];
        return (
          (prev ? (t.x - prev.x - prev.w > t.h * 1.45 ? "\t" : " ") : "") +
          t.text
        );
      });
      const text = parts.join("");
      const times = [
        ...text.matchAll(
          /\b\d{1,2}[:.]\d{2}\s*(?:am|pm)?\s*[-��]\s*\d{1,2}[:.]\d{2}\s*(?:am|pm)?\b/gi,
        ),
      ];
      if (times.length >= 2 && !/^(mon|tue|wed|thu|fri|sat|sun)/i.test(text)) {
        columns = times.map((m) => {
          let offset = 0;
          for (let i = 0; i < parts.length; i++) {
            const t = tokens[i],
              before = parts[i].length - t.text.length;
            if (offset + parts[i].length > m.index!) {
              return (
                t.x +
                (Math.max(0, m.index! - offset - before) * t.w) / t.text.length
              );
            }
            offset += parts[i].length;
          }
          return 0;
        });
      } else if (
        columns.length &&
        /^(mon|tue|wed|thu|fri|sat|sun)/i.test(text) &&
        !times.length &&
        tokens.length >= 2
      ) {
        const gap = columns[1] - columns[0];
        if (gap > 0 && tokens[0].x < columns[0] - gap * 0.2) {
          const cells = Array(columns.length + 1).fill("");
          for (const token of tokens) {
            const col = columns.filter((x) => token.x >= x - gap * 0.22).length;
            cells[col] = (cells[col] + " " + token.text).trim();
          }
          return cells.join("\t");
        }
      }
      return text;
    })
    .join("\n");
}
export async function extract(file: File, progress: (msg: string) => void) {
  if (file.size > 10_000_000) throw Error("Use a file smaller than 10 MB.");
  if (/\.(csv|tsv|txt)$/i.test(file.name)) {
    if (file.size > 150000) throw Error("Use a shorter schedule.");
    return file.text();
  }
  let worker: import("tesseract.js").Worker | undefined;
  async function scan(canvas: HTMLCanvasElement) {
    progress("Reading printed text on this device…");
    const { createWorker, OEM, PSM } = await import("tesseract.js");
    const base = location.origin + "/readers";
    worker ??= await createWorker("eng", OEM.LSTM_ONLY, {
      workerPath: base + "/worker.min.js",
      corePath: base + "/tesseract-core-lstm.wasm.js",
      langPath: base,
      workerBlobURL: false,
    });
    await worker.setParameters({
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
      preserve_interword_spaces: "1",
    });
    const { data } = await worker.recognize(
      canvas,
      {},
      { text: true, blocks: true },
    );
    const words =
      data.blocks?.flatMap((b) =>
        b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)),
      ) || [];
    const grid = arrange(
      words.map(({ text, bbox: b }) => ({
        text,
        x: b.x0,
        y: b.y0,
        w: b.x1 - b.x0,
        h: b.y1 - b.y0,
      })),
    );
    return parseSchedule(grid).rows.length >
      parseSchedule(data.text).rows.length
      ? grid
      : data.text;
  }
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  try {
    if (/\.pdf$/i.test(file.name)) {
      const pdf = await import("pdfjs-dist");
      pdf.GlobalWorkerOptions.workerSrc = "/readers/pdf.worker.min.mjs";
      const task = pdf.getDocument({ data: await file.arrayBuffer() });
      try {
        const doc = await task.promise;
        if (doc.numPages > 6)
          throw Error("Choose a timetable PDF with six pages or fewer.");
        const pages: string[] = [];
        for (let n = 1; n <= doc.numPages; n++) {
          progress("Reading page " + n + " of " + doc.numPages + "…");
          const page = await doc.getPage(n),
            content = await page.getTextContent();
          const text = arrange(
            content.items.flatMap((t) =>
              "str" in t && t.str.trim()
                ? [
                    {
                      x: t.transform[4],
                      y: -t.transform[5],
                      w: t.width,
                      h: t.height,
                      text: t.str.trim(),
                    },
                  ]
                : [],
            ),
          );
          if (parseSchedule(text).rows.length) {
            pages.push(text);
            continue;
          }
          const vp = page.getViewport({ scale: 1 }),
            viewport = page.getViewport({
              scale: Math.min(3, 2200 / Math.max(vp.width, vp.height)),
            });
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          await page.render({ canvas, canvasContext: ctx, viewport }).promise;
          const scanned = await scan(canvas);
          pages.push(scanned.trim() || text);
        }
        return pages.join("\n");
      } finally {
        await task.destroy();
      }
    }
    if (!/\.(png|jpe?g|webp)$/i.test(file.name))
      throw Error("Choose PDF, PNG, JPEG, WebP, TXT, TSV or CSV.");
    const image = await createImageBitmap(file);
    const scale = Math.min(2, 2200 / Math.max(image.width, image.height));
    canvas.width = image.width * scale;
    canvas.height = image.height * scale;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    return await scan(canvas);
  } finally {
    await worker?.terminate();
    canvas.width = canvas.height = 0;
  }
}
