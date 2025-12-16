import { parseCSVFile } from "./utils/csvParser";
import CSVUpload from "./components/CSVUpload";
import { useState } from "react";
// Utility to convert table data to CSV and trigger download
function exportComparisonToCSV({
  csvTable1,
  csvTable2,
  selectedCSV1,
  selectedCSV2,
}: {
  csvTable1: Array<Record<string, string>>;
  csvTable2: Array<Record<string, string>>;
  selectedCSV1: File | null;
  selectedCSV2: File | null;
}) {
  if (!csvTable1.length && !csvTable2.length) return;
  const key1 = csvTable1[0] ? Object.keys(csvTable1[0])[0] : null;
  const key2 = csvTable2[0] ? Object.keys(csvTable2[0])[0] : null;
  const keyCol = key1 || key2 || "Key";
  const map1 = new Map(csvTable1.map((row) => [row[keyCol], row]));
  const map2 = new Map(csvTable2.map((row) => [row[keyCol], row]));
  const allKeys = Array.from(
    new Set([
      ...csvTable1.map((row) => row[keyCol]),
      ...csvTable2.map((row) => row[keyCol]),
    ])
  ).filter((k) => k && k.trim() !== "");

  // Compose header
  const header = [
    keyCol,
    selectedCSV1 ? selectedCSV1.name : "Last Year",
    selectedCSV2 ? selectedCSV2.name : "This Year",
    "% Difference",
    "Projected Budget",
  ];
  const rows = [header];

  allKeys.forEach((k) => {
    const row1 = map1.get(k);
    const row2 = map2.get(k);
    const val1 = row1 ? Object.values(row1)[1] : "";
    const val2 = row2 ? Object.values(row2)[1] : "";
    // Calculate percent difference
    let percentDiff = "";
    const num1 = parseFloat((val1 || "").replace(/[^\d.-]/g, ""));
    const num2 = parseFloat((val2 || "").replace(/[^\d.-]/g, ""));
    if (!isNaN(num1) && !isNaN(num2) && num1 !== 0) {
      percentDiff = (((num2 - num1) / Math.abs(num1)) * 100).toFixed(1) + "%";
    } else if (!isNaN(num1) && !isNaN(num2) && num1 === 0 && num2 !== 0) {
      percentDiff = "∞";
    } else if (!isNaN(num1) && !isNaN(num2) && num1 === 0 && num2 === 0) {
      percentDiff = "0%";
    }
    // Projected budget logic (10% cap, 10% increase for new)
    let projected = "";
    if (!isNaN(num2) && !isNaN(num1) && num1 !== 0) {
      let rawDiff = (num2 - num1) / Math.abs(num1);
      let cappedDiff =
        Math.abs(rawDiff) > 0.1 ? 0.1 * Math.sign(rawDiff) : rawDiff;
      let projectedValue = num2 * (1 + cappedDiff);
      projected = projectedValue.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    } else if (!isNaN(num2) && (isNaN(num1) || num1 === 0)) {
      let projectedValue = num2 * 1.1;
      projected = projectedValue.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    } else if (!isNaN(num1)) {
      projected = num1.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    }
    rows.push([k, val1, val2, percentDiff, projected]);
  });

  // Convert to CSV string
  const csvString = rows
    .map((row) =>
      row
        .map((cell) =>
          typeof cell === "string" && (cell.includes(",") || cell.includes('"'))
            ? `"${cell.replace(/"/g, '""')}"`
            : cell
        )
        .join(",")
    )
    .join("\r\n");

  // Download
  const blob = new Blob([csvString], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "projected_budget.csv";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 0);
}
function App() {
  const [selectedCSV1, setSelectedCSV1] = useState<File | null>(null);
  const [selectedCSV2, setSelectedCSV2] = useState<File | null>(null);
  const [csvTable1, setCsvTable1] = useState<Array<Record<string, string>>>([]);
  const [csvTable2, setCsvTable2] = useState<Array<Record<string, string>>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");

  const handleCSVSelect = async (file: File, which: 1 | 2) => {
    if (which === 1) {
      setSelectedCSV1(file);
      setCsvTable1([]);
    } else {
      setSelectedCSV2(file);
      setCsvTable2([]);
    }
    setError("");
    setLoading(true);
    try {
      const table = await parseCSVFile(file);
      if (which === 1) {
        setCsvTable1(table);
        console.log("Parsed CSV Table 1:", table);
      } else {
        setCsvTable2(table);
        console.log("Parsed CSV Table 2:", table);
      }
    } catch (err) {
      console.error("CSV Parse Error:", err);
      setError("Failed to parse CSV.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="App"
      style={{
        minHeight: "100vh",
        minWidth: "100vw",
        background: "#232323",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      <h1
        style={{
          color: "#fff",
          margin: "2.5rem 0 2rem 0",
          fontSize: "2.5rem",
          letterSpacing: "1px",
          fontWeight: 700,
          textAlign: "center",
        }}
      >
        Budget Creator
      </h1>
      <div
        style={{
          width: "100%",
          maxWidth: 900,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <main
          style={{
            width: "100%",
            background: "#fff",
            borderRadius: 16,
            boxShadow: "0 2px 12px rgba(0,0,0,0.07)",
            padding: "2rem",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "2rem",
              width: "100%",
            }}
          >
            <div>
              <h3 style={{ margin: 0, fontWeight: 600 }}>
                Upload Last Year CSV
              </h3>
              <div
                style={{ marginBottom: 8, color: "#4f46e5", fontWeight: 500 }}
              >
                Select and upload your <b>Last Year</b> CSV file:
              </div>
              <CSVUpload onFileSelect={(file) => handleCSVSelect(file, 1)} />
              {selectedCSV1 && (
                <div
                  style={{
                    marginTop: "1rem",
                    color: "#2d3748",
                    fontWeight: 600,
                    width: "100%",
                  }}
                >
                  <span>Selected CSV 1:</span>{" "}
                  <span style={{ fontWeight: 400 }}>{selectedCSV1.name}</span>
                  {loading && (
                    <div style={{ marginTop: 8, color: "#888" }}>
                      Parsing CSV...
                    </div>
                  )}
                  {error && (
                    <div style={{ marginTop: 8, color: "red" }}>{error}</div>
                  )}
                  {/* Table and JSON display removed for CSV 1 */}
                </div>
              )}
            </div>
            <div>
              <h3 style={{ margin: 0, fontWeight: 600 }}>
                Upload This Year CSV
              </h3>
              <div
                style={{ marginBottom: 8, color: "#7c3aed", fontWeight: 500 }}
              >
                Select and upload your <b>This Year</b> CSV file:
              </div>
              <CSVUpload onFileSelect={(file) => handleCSVSelect(file, 2)} />
              {selectedCSV2 && (
                <div
                  style={{
                    marginTop: "1rem",
                    color: "#2d3748",
                    fontWeight: 600,
                    width: "100%",
                  }}
                >
                  <span>Selected CSV 2:</span>{" "}
                  <span style={{ fontWeight: 400 }}>{selectedCSV2.name}</span>
                  {loading && (
                    <div style={{ marginTop: 8, color: "#888" }}>
                      Parsing CSV...
                    </div>
                  )}
                  {error && (
                    <div style={{ marginTop: 8, color: "red" }}>{error}</div>
                  )}
                  {/* Table and JSON display removed for CSV 2 */}
                </div>
              )}
            </div>

            {/* Side-by-side comparison table */}
            {csvTable1.length > 0 || csvTable2.length > 0 ? (
              <div style={{ marginTop: "2.5rem", width: "100%" }}>
                <h3 style={{ textAlign: "center", marginBottom: 12 }}>
                  Side-by-Side Comparison
                </h3>
                <div style={{ textAlign: "right", marginBottom: 8 }}>
                  <button
                    onClick={() =>
                      exportComparisonToCSV({
                        csvTable1,
                        csvTable2,
                        selectedCSV1,
                        selectedCSV2,
                      })
                    }
                    style={{
                      background: "#4f46e5",
                      color: "#fff",
                      border: "none",
                      borderRadius: 6,
                      padding: "8px 18px",
                      fontWeight: 700,
                      fontSize: 16,
                      cursor: "pointer",
                      boxShadow: "0 1px 4px rgba(0,0,0,0.10)",
                      marginBottom: 8,
                    }}
                  >
                    Save as CSV
                  </button>
                </div>
                <div style={{ overflowX: "auto" }}>
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "separate",
                      borderSpacing: 0,
                      background: "#232323",
                      borderRadius: 8,
                      color: "#fff",
                      fontWeight: 500,
                      boxShadow: "0 2px 12px rgba(0,0,0,0.18)",
                    }}
                  >
                    <thead>
                      <tr style={{ background: "#111827" }}>
                        <th
                          style={{
                            padding: 10,
                            border: "2px solid #4f46e5",
                            background: "#1e293b",
                            color: "#a5b4fc",
                            fontWeight: 700,
                          }}
                        >
                          {csvTable1[0]
                            ? Object.keys(csvTable1[0])[0]
                            : csvTable2[0]
                            ? Object.keys(csvTable2[0])[0]
                            : "Key"}
                        </th>
                        <th
                          style={{
                            padding: 10,
                            border: "2px solid #4f46e5",
                            background: "#312e81",
                            color: "#facc15",
                            fontWeight: 700,
                          }}
                        >
                          {selectedCSV1 ? selectedCSV1.name : "Last Year"}
                        </th>
                        <th
                          style={{
                            padding: 10,
                            border: "2px solid #4f46e5",
                            background: "#7c3aed",
                            color: "#fff",
                            fontWeight: 700,
                          }}
                        >
                          {selectedCSV2 ? selectedCSV2.name : "This Year"}
                        </th>
                        <th
                          style={{
                            padding: 10,
                            border: "2px solid #4f46e5",
                            background: "#059669",
                            color: "#fff",
                            fontWeight: 700,
                          }}
                        >
                          % Difference
                        </th>
                        <th
                          style={{
                            padding: 10,
                            border: "2px solid #4f46e5",
                            background: "#f59e42",
                            color: "#fff",
                            fontWeight: 700,
                          }}
                        >
                          Projected Budget
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        // Determine key column name
                        const key1 = csvTable1[0]
                          ? Object.keys(csvTable1[0])[0]
                          : null;
                        const key2 = csvTable2[0]
                          ? Object.keys(csvTable2[0])[0]
                          : null;
                        const keyCol = key1 || key2;
                        if (!keyCol) return null;

                        // Build maps for fast lookup
                        const map1 = new Map(
                          csvTable1.map((row) => [row[keyCol], row])
                        );
                        const map2 = new Map(
                          csvTable2.map((row) => [row[keyCol], row])
                        );
                        // Union of all keys
                        const allKeys = Array.from(
                          new Set([
                            ...csvTable1.map((row) => row[keyCol]),
                            ...csvTable2.map((row) => row[keyCol]),
                          ])
                        ).filter((k) => k && k.trim() !== "");

                        // For each key, show values from both tables
                        return allKeys.map((k, idx) => {
                          const row1 = map1.get(k);
                          const row2 = map2.get(k);
                          // Show all columns except key
                          const val1 = row1 ? Object.values(row1)[1] : "";
                          const val2 = row2 ? Object.values(row2)[1] : "";
                          // Calculate percent difference
                          let percentDiff = "";
                          const num1 = parseFloat(
                            (val1 || "").replace(/[^\d.-]/g, "")
                          );
                          const num2 = parseFloat(
                            (val2 || "").replace(/[^\d.-]/g, "")
                          );
                          if (!isNaN(num1) && !isNaN(num2) && num1 !== 0) {
                            percentDiff =
                              (((num2 - num1) / Math.abs(num1)) * 100).toFixed(
                                1
                              ) + "%";
                          } else if (
                            !isNaN(num1) &&
                            !isNaN(num2) &&
                            num1 === 0 &&
                            num2 !== 0
                          ) {
                            percentDiff = "∞";
                          } else if (
                            !isNaN(num1) &&
                            !isNaN(num2) &&
                            num1 === 0 &&
                            num2 === 0
                          ) {
                            percentDiff = "0%";
                          }
                          // Projected budget: most recent year * (1 + min(abs(percentDiff), 10%) * sign)
                          // If there is a value in the current year but not the previous year, increase it by 10%
                          let projected = "";
                          if (!isNaN(num2) && !isNaN(num1) && num1 !== 0) {
                            let rawDiff = (num2 - num1) / Math.abs(num1);
                            let cappedDiff =
                              Math.abs(rawDiff) > 0.1
                                ? 0.1 * Math.sign(rawDiff)
                                : rawDiff;
                            let projectedValue = num2 * (1 + cappedDiff);
                            projected = projectedValue.toLocaleString(
                              undefined,
                              {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              }
                            );
                          } else if (
                            !isNaN(num2) &&
                            (isNaN(num1) || num1 === 0)
                          ) {
                            // Only current year exists, increase by 10%
                            let projectedValue = num2 * 1.1;
                            projected = projectedValue.toLocaleString(
                              undefined,
                              {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              }
                            );
                          } else if (!isNaN(num1)) {
                            projected = num1.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            });
                          }
                          return (
                            <tr
                              key={k}
                              style={{
                                background:
                                  idx % 2 === 0 ? "#18181b" : "#27272a",
                              }}
                            >
                              <td
                                style={{
                                  padding: 10,
                                  border: "2px solid #4f46e5",
                                  fontWeight: 600,
                                  color: "#facc15",
                                }}
                              >
                                {k}
                              </td>
                              <td
                                style={{
                                  padding: 10,
                                  border: "2px solid #4f46e5",
                                  color: "#fbbf24",
                                  background: "#1e293b",
                                }}
                              >
                                {val1}
                              </td>
                              <td
                                style={{
                                  padding: 10,
                                  border: "2px solid #4f46e5",
                                  color: "#fff",
                                  background: "#7c3aed",
                                }}
                              >
                                {val2}
                              </td>
                              <td
                                style={{
                                  padding: 10,
                                  border: "2px solid #4f46e5",
                                  color: "#059669",
                                  background: "#d1fae5",
                                  fontWeight: 700,
                                }}
                              >
                                {percentDiff}
                              </td>
                              <td
                                style={{
                                  padding: 10,
                                  border: "2px solid #4f46e5",
                                  color: "#f59e42",
                                  background: "#fff7ed",
                                  fontWeight: 700,
                                }}
                              >
                                {projected}
                              </td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
