import { toast } from 'react-hot-toast';
import { API_BASE_URL_PORTAL } from '../apiConfig';

const hasExportPermission = () => {
  try {
    const userStr = localStorage.getItem('user');
    if (!userStr) return false;
    const user = JSON.parse(userStr);
    return user?.can_export_copy === 1 || user?.can_export_copy === true;
  } catch (e) {
    return false;
  }
};

export const exportToCsv = async (filename, columns, rows, options = {}) => {
  if (!hasExportPermission()) {
    toast.error("Security Alert: You do not have permission to export data.");
    // Report violation dynamically
    fetch(`${API_BASE_URL_PORTAL}/api/security/log-violation`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ 
        actionType: "CSV Data Export Attempt", 
        details: `Attempted to export data to file: ${filename || 'Unknown CSV File'}` 
      }),
    }).catch(err => console.error(err));
    return false;
  }
  if (!Array.isArray(columns) || columns.length === 0) return;
  const safeRows = Array.isArray(rows) ? rows : [];

  const toCell = (value) => {
    if (value === null || value === undefined) return "";
    const str = String(value);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const header = columns.map((c) => toCell(c.header)).join(",");
  const body = safeRows
    .map((row) =>
      columns
        .map((c) => {
          const raw = typeof c.accessor === "function" ? c.accessor(row) : row?.[c.accessor];
          return toCell(raw);
        })
        .join(",")
    )
    .join("\n");

  const csv = `${header}\n${body}`;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const useSaveDialog = options.useSaveDialog !== false;

  if (useSaveDialog && typeof window !== "undefined" && window.showSaveFilePicker) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: filename || "export.csv",
        types: [
          {
            description: "CSV file",
            accept: { "text/csv": [".csv"] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return true;
    } catch (err) {
      if (err && err.name === "AbortError") return false;
    }
  }

  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.setAttribute("download", filename || "export.csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
};
