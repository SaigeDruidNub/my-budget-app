import Papa from "papaparse";

export function parseCSVFile(
  file: File
): Promise<Array<Record<string, string>>> {
  return new Promise((resolve, reject) => {
    interface CSVParseResult {
      data: Array<Record<string, string>>;
    }

    interface CSVParseError {
      message: string;
    }

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results: CSVParseResult) => {
        resolve(results.data as Array<Record<string, string>>);
      },
      error: (err: CSVParseError) => {
        reject(err);
      },
    });
  });
}
