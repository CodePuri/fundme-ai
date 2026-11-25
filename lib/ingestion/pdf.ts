// Polyfill minimal browser DOM globals required by some PDF parsers in Node.js serverless runtimes
if (typeof globalThis !== "undefined") {
  if (typeof (globalThis as Record<string, unknown>).DOMMatrix === "undefined") {
    (globalThis as Record<string, unknown>).DOMMatrix = class DOMMatrix {
      a = 1; b = 0; c = 0; d = 1; e = 0; f = 0;
      m11 = 1; m12 = 0; m13 = 0; m14 = 0;
      m21 = 0; m22 = 1; m23 = 0; m24 = 0;
      m31 = 0; m32 = 0; m33 = 1; m34 = 0;
      m41 = 0; m42 = 0; m43 = 0; m44 = 1;
      is2D = true;
      isIdentity = true;
      inverse() { return new ((globalThis as Record<string, unknown>).DOMMatrix as new () => unknown)(); }
      multiply() { return new ((globalThis as Record<string, unknown>).DOMMatrix as new () => unknown)(); }
      translate() { return new ((globalThis as Record<string, unknown>).DOMMatrix as new () => unknown)(); }
      scale() { return new ((globalThis as Record<string, unknown>).DOMMatrix as new () => unknown)(); }
      rotate() { return new ((globalThis as Record<string, unknown>).DOMMatrix as new () => unknown)(); }
      transformPoint() { return { x: 0, y: 0, z: 0, w: 1 }; }
    };
  }
  if (typeof (globalThis as Record<string, unknown>).ImageData === "undefined") {
    (globalThis as Record<string, unknown>).ImageData = class ImageData {
      data: Uint8ClampedArray;
      width: number;
      height: number;
      constructor(w: number, h: number) {
        this.width = w;
        this.height = h;
        this.data = new Uint8ClampedArray(w * h * 4);
      }
    };
  }
  if (typeof (globalThis as Record<string, unknown>).Path2D === "undefined") {
    (globalThis as Record<string, unknown>).Path2D = class Path2D {};
  }
}

export const MAX_PDF_BYTES = 10 * 1024 * 1024;

export type IngestedPdf = {
  filename: string;
  success: boolean;
  pageCount: number;
  extractedText: string;
  slideSections: Array<{ slideIndex: number; title: string; content: string }>;
  detectedSections: string[];
  error?: string;
  parsedAt: string;
};

function decodePdfLiteralString(raw: string): string {
  return raw
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\r")
    .replace(/\\t/g, "\t")
    .replace(/\\([()\\])/g, "$1")
    .trim();
}

export function extractBalancedPdfStrings(str: string): string[] {
  const results: string[] = [];
  for (let i = 0; i < str.length; i++) {
    if (str[i] === "(") {
      let depth = 1;
      let chunk = "";
      i++;
      while (i < str.length && depth > 0) {
        if (str[i] === "\\" && i + 1 < str.length) {
          chunk += str[i] + str[i + 1];
          i += 2;
          continue;
        }
        if (str[i] === "(") depth++;
        else if (str[i] === ")") depth--;
        if (depth > 0) chunk += str[i];
        i++;
      }
      const decoded = decodePdfLiteralString(chunk);
      if (decoded && !/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(decoded)) {
        results.push(decoded);
      }
    }
  }
  return results;
}

export function extractRawPdfText(buffer: Buffer | Uint8Array): string {
  const str = Buffer.from(buffer).toString("latin1");
  const btBlocks = [...str.matchAll(/\bBT\b([\s\S]*?)\bET\b/g)];
  if (btBlocks.length > 0) {
    const lines = btBlocks
      .map((match) => extractBalancedPdfStrings(match[1]).join(" ").trim())
      .filter(Boolean);
    if (lines.length > 0) {
      return lines.join("\n").trim();
    }
  }
  return extractBalancedPdfStrings(str).join("\n").trim();
}

export async function parsePdfBuffer(
  buffer: Buffer | Uint8Array,
  filename: string,
): Promise<IngestedPdf> {
  const parsedAt = new Date().toISOString();

  if (!buffer || buffer.byteLength === 0) {
    return {
      filename,
      success: false,
      pageCount: 0,
      extractedText: "",
      slideSections: [],
      detectedSections: [],
      error: "PDF file was empty.",
      parsedAt,
    };
  }

  if (buffer.byteLength > MAX_PDF_BYTES) {
    return {
      filename,
      success: false,
      pageCount: 0,
      extractedText: "",
      slideSections: [],
      detectedSections: [],
      error: "Pitch deck exceeds 10 MB limit.",
      parsedAt,
    };
  }

  let fullText = "";

  // 1. Run pdf-parse FIRST so FlateDecode streams, UTF-16 text, and -- N of M -- page boundaries are preserved
  try {
    const { PDFParse } = await import("pdf-parse");
    const data = buffer instanceof Uint8Array && !Buffer.isBuffer(buffer)
      ? buffer
      : new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    const parser = new PDFParse({ data });
    const textResult = await parser.getText();
    await parser.destroy().catch(() => {});

    const candidate = (textResult?.text || "").trim();
    const meaningful = candidate.replace(/--\s*\d+\s+of\s+\d+\s*--/g, "").trim();
    if (meaningful.length > 0) {
      fullText = candidate;
    }
  } catch (err) {
    console.warn(
      "PDFParse extraction failed, attempting balanced-paren fallback:",
      err instanceof Error ? err.message : String(err),
    );
  }

  // 2. Fallback to balanced-parenthesis PDF text operator extractor
  if (!fullText) {
    try {
      const rawText = extractRawPdfText(buffer);
      if (rawText.length > 0) {
        fullText = rawText;
      }
    } catch (err) {
      console.warn(
        "Raw PDF balanced-paren extraction failed:",
        err instanceof Error ? err.message : String(err),
      );
    }
  }

  if (!fullText) {
    return {
      filename,
      success: false,
      pageCount: 0,
      extractedText: "",
      slideSections: [],
      detectedSections: [],
      error: "PDF was empty or contained only scanned images without extractable text.",
      parsedAt,
    };
  }

  // Split text cleanly across form-feeds, pdf-parse "-- N of M --" markers, and Slide/Page headings
  const rawPages = fullText
    .split(/\f|--\s*\d+\s+of\s+\d+\s*--|\n(?=(?:Slide|Page)\s+\d+\b)/gi)
    .map((page) => page.trim())
    .filter((page) => page.length > 0);
  const pages = rawPages.length > 1
    ? rawPages
    : fullText
        .split(/\n{3,}/)
        .map((page) => page.trim())
        .filter((page) => page.length > 0);

  const slideSections = pages
    .map((pageText, index) => {
      const clean = pageText.replace(/\s+/g, " ").trim();
      const firstLine = clean.slice(0, 80);
      return {
        slideIndex: index + 1,
        title: firstLine || `Slide ${index + 1}`,
        content: clean.slice(0, 1000),
      };
    })
    .filter((s) => s.content.length > 0)
    .slice(0, 30);

  const detectedSections: string[] = [];
  const lower = pages.join("\n").toLowerCase();
  if (/\b(problem|pain point|challenge|the problem)\b/i.test(lower)) detectedSections.push("problem");
  if (/\b(solution|how it works|our product|what we do|the solution)\b/i.test(lower)) detectedSections.push("solution");
  if (/\b(market size|tam|sam|som|market opportunity)\b/i.test(lower)) detectedSections.push("market");
  if (/\b(traction|revenue|mrr|arr|users|growth|customers|metrics)\b/i.test(lower)) detectedSections.push("traction");
  if (/\b(business model|monetization|pricing|unit economics)\b/i.test(lower)) detectedSections.push("business-model");
  if (/\b(competition|competitive landscape|alternatives|differentiation|why us)\b/i.test(lower)) detectedSections.push("competition");
  if (/\b(team|founders|advisors|experience|background)\b/i.test(lower)) detectedSections.push("team");
  if (/\b(the ask|fundraising|use of funds|raising|round|milestones)\b/i.test(lower)) detectedSections.push("funding-ask");

  return {
    filename,
    success: true,
    pageCount: slideSections.length || 1,
    extractedText: fullText.slice(0, 20_000),
    slideSections,
    detectedSections,
    parsedAt,
  };
}
