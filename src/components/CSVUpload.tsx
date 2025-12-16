import React, { useRef } from "react";

interface CSVUploadProps {
  onFileSelect: (file: File) => void;
}

const CSVUpload: React.FC<CSVUploadProps> = ({ onFileSelect }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === "text/csv") {
      onFileSelect(file);
    } else {
      alert("Please select a valid CSV file.");
    }
  };

  return (
    <div>
      <input
        type="file"
        accept=".csv,text/csv"
        ref={fileInputRef}
        onChange={handleFileChange}
        style={{ display: "none" }}
      />
      <button onClick={() => fileInputRef.current?.click()}>Upload CSV</button>
    </div>
  );
};

export default CSVUpload;
