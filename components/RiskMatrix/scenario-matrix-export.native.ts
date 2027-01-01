import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import {
  buildScenarioMatrixCsv,
  buildScenarioMatrixPdfHtml,
  createExportFilename,
  type ExportShareAnchor,
} from "./scenario-matrix-export-common";
import type { RiskScenario } from "./scenario-types";

function getAnchor(anchor?: ExportShareAnchor): ExportShareAnchor {
  return anchor ?? { x: 0, y: 0, width: 1, height: 1 };
}

async function ensureSharingAvailable() {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("File sharing is unavailable on this device.");
  }
}

export async function exportScenarioMatrixCsv(
  title: string,
  scenarios: RiskScenario[],
  anchor?: ExportShareAnchor,
): Promise<void> {
  await ensureSharingAvailable();
  const filename = createExportFilename(title, "csv");
  const file = new File(Paths.cache, filename);
  file.create({ overwrite: true });
  await file.write(buildScenarioMatrixCsv(title, scenarios));
  await Sharing.shareAsync(file.uri, {
    anchor: getAnchor(anchor),
    dialogTitle: `Share ${filename}`,
    mimeType: "text/csv",
    UTI: "public.comma-separated-values-text",
  });
}

export async function exportScenarioMatrixPdf(
  title: string,
  scenarios: RiskScenario[],
  anchor?: ExportShareAnchor,
): Promise<void> {
  await ensureSharingAvailable();
  const { uri } = await Print.printToFileAsync({
    html: buildScenarioMatrixPdfHtml(title, scenarios),
  });
  const filename = createExportFilename(title, "pdf");
  await Sharing.shareAsync(uri, {
    anchor: getAnchor(anchor),
    dialogTitle: `Share ${filename}`,
    mimeType: "application/pdf",
    UTI: "com.adobe.pdf",
  });
}
