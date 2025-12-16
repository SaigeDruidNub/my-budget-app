import {
  getDocument,
  GlobalWorkerOptions,
  type PDFDocumentProxy,
} from "pdfjs-dist";
// Import the worker as a URL for Vite
// @ts-ignore
import pdfjsWorker from "pdfjs-dist/build/pdf.worker.mjs?url";
GlobalWorkerOptions.workerSrc = pdfjsWorker;

export async function extractTextFromPDF(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf: PDFDocumentProxy = await getDocument({ data: arrayBuffer })
    .promise;
  let fullText = "";

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const pageText = content.items.map((item: any) => item.str).join(" ");
    fullText += pageText + "\n";
  }

  return fullText;
}

/**
 * Parses table data from extracted PDF text, skipping lines until a header is found.
 * @param text The extracted PDF text
 * @param headerPattern A string or RegExp to identify the header line (e.g., /DISTRIBUTION ACCOUNT\s+TOTAL/)
 */
export function parseTableFromText(
    text: string,
    headerPattern: RegExp | string = /DISTRIBUTION ACCOUNT\s+TOTAL/
  ): Array<Record<string, string>> {
    const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);

    // Find the header line index
    const headerIndex = typeof headerPattern === 'string'
      ? lines.findIndex(line => line.includes(headerPattern))
      : lines.findIndex(line => headerPattern.test(line));

    if (headerIndex === -1 || headerIndex === lines.length - 1) return [];

    const header = lines[headerIndex].split(/\s{2,}|\t+/).map(h => h.trim());
    const rows = lines.slice(headerIndex + 1).map(line => line.split(/\s{2,}|\t+/));

    return rows
      .filter(cols => cols.length === header.length)
      .map(cols => Object.fromEntries(header.map((h, i) => [h, cols[i]])));
}
