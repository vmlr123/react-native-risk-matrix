import * as Print from "expo-print";

import {
  buildScenarioMatrixCsv,
  buildScenarioMatrixPdfHtml,
  createExportFilename,
  type ExportShareAnchor,
} from "./scenario-matrix-export-common";
import type { RiskScenario } from "./scenario-types";

export async function exportScenarioMatrixCsv(
  title: string,
  scenarios: RiskScenario[],
  _anchor?: ExportShareAnchor,
): Promise<void> {
  const csv = new Blob([buildScenarioMatrixCsv(title, scenarios)], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(csv);
  const link = document.createElement("a");
  link.href = url;
  link.download = createExportFilename(title, "csv");
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportScenarioMatrixPdf(
  title: string,
  scenarios: RiskScenario[],
  _anchor?: ExportShareAnchor,
): Promise<void> {
  await Print.printAsync({
    html: buildScenarioMatrixPdfHtml(title, scenarios),
  });
}
