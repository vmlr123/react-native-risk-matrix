import type { ExportShareAnchor } from "./scenario-matrix-export-common";
import type { RiskScenario } from "./scenario-types";

export declare function exportScenarioMatrixCsv(
  title: string,
  scenarios: RiskScenario[],
  anchor?: ExportShareAnchor,
): Promise<void>;

export declare function exportScenarioMatrixPdf(
  title: string,
  scenarios: RiskScenario[],
  anchor?: ExportShareAnchor,
): Promise<void>;
