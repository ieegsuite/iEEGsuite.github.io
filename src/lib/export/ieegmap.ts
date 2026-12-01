import type { IeegPlanFile } from "../../types";

export function saveIeegmapFile(file: IeegPlanFile, filename: string) {
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".ieegmap") ? filename : `${filename}.ieegmap`;
  link.click();
  URL.revokeObjectURL(url);
}
