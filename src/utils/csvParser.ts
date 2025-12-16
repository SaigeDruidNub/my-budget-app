import Papa from "papaparse";

export function parseCSVFile(
  file: File
): Promise<Array<Record<string, string>>> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        resolve(results.data as Array<Record<string, string>>);
      },
      error: (err) => {
        reject(err);
      },
    });
  });
}
