export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const cell = (value: string | number) => {
    if (typeof value === "number") return String(value);
    const safe = /^\s*[=+@\-＝＋＠－]|^[\t\r\n]/u.test(value) ? `'${value}` : value;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  const href = URL.createObjectURL(new Blob(["\uFEFF", rows.map((row) => row.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
}
