import {
  getRiskLevel,
  RISK_LEVEL_BACKGROUND_COLORS,
  RISK_LEVEL_COLORS,
} from "./scenario-risk";
import type { RiskScenario } from "./scenario-types";

export type ExportShareAnchor = {
  x: number;
  y: number;
  width: number;
  height: number;
};

function escapeCsv(value: string | number): string {
  const text = String(value);
  const safeText = /^[\t\r\n ]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replace(/"/g, '""')}"`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function createExportFilename(
  title: string,
  extension: "csv" | "pdf",
): string {
  const slug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "risk-matrix";
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  return `${slug}-${timestamp}.${extension}`;
}

export function buildScenarioMatrixCsv(
  title: string,
  scenarios: RiskScenario[],
): string {
  const rows = [
    [
      "Matrix name",
      "Scenario ID",
      "Scenario name",
      "Impact",
      "Likelihood",
      "Risk level",
    ],
    ...[...scenarios]
      .sort((left, right) => left.id - right.id)
      .map((scenario) => [
        title,
        scenario.id,
        scenario.name,
        scenario.impact,
        scenario.likelihood,
        getRiskLevel(scenario.impact, scenario.likelihood),
      ]),
  ];

  return `\uFEFF${rows.map((row) => row.map(escapeCsv).join(",")).join("\r\n")}`;
}

export function buildScenarioMatrixPdfHtml(
  title: string,
  scenarios: RiskScenario[],
): string {
  const sortedScenarios = [...scenarios].sort(
    (left, right) => left.id - right.id,
  );
  const matrixRows = [5, 4, 3, 2, 1]
    .map((likelihood) => {
      const cells = [1, 2, 3, 4, 5]
        .map((impact) => {
          const level = getRiskLevel(impact, likelihood);
          const scenarioIds = sortedScenarios
            .filter(
              (scenario) =>
                scenario.impact === impact &&
                scenario.likelihood === likelihood,
            )
            .map((scenario) => scenario.id)
            .join(", ");
          return `<td style="background:${RISK_LEVEL_BACKGROUND_COLORS[level]}">${scenarioIds || "—"}</td>`;
        })
        .join("");
      return `<tr><th scope="row">${likelihood}</th>${cells}</tr>`;
    })
    .join("");

  const scenarioRows = sortedScenarios
    .map((scenario) => {
      const level = getRiskLevel(scenario.impact, scenario.likelihood);
      return `<tr>
        <td>${scenario.id}</td>
        <td>${escapeHtml(scenario.name)}</td>
        <td>${scenario.impact}</td>
        <td>${scenario.likelihood}</td>
        <td class="risk" style="color:${RISK_LEVEL_COLORS[level]}">${level}</td>
      </tr>`;
    })
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(title)} - Risk matrix</title>
  <style>
    @page { size: landscape; margin: 14mm; }
    body { color: #0f172a; font: 12px Arial, sans-serif; }
    h1 { margin-bottom: 4px; font-size: 24px; }
    p { margin-top: 0; color: #64748b; }
    h2 { margin: 22px 0 8px; font-size: 16px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #cbd5e1; padding: 7px; text-align: left; }
    .matrix th, .matrix td { text-align: center; }
    .matrix td { height: 34px; }
    .legend { display: flex; flex-wrap: wrap; gap: 8px 16px; margin-top: 8px; color: #475569; }
    .legend .level { font-weight: bold; }
    .risk { font-weight: bold; }
  </style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <p>${sortedScenarios.length} scenarios · Exported ${escapeHtml(
    new Date().toLocaleString(),
  )}</p>
  <h2>Exposure map</h2>
  <table class="matrix">
    <thead><tr><th>Likelihood \\ Impact</th>${[1, 2, 3, 4, 5]
      .map((impact) => `<th>${impact}</th>`)
      .join("")}</tr></thead>
    <tbody>${matrixRows}</tbody>
  </table>
  <div class="legend">
    <span class="level" style="color:${RISK_LEVEL_COLORS.Low}">Low risk</span>
    <span class="level" style="color:${RISK_LEVEL_COLORS.Medium}">Medium risk</span>
    <span class="level" style="color:${RISK_LEVEL_COLORS.High}">High risk</span>
    <span>1 Very low</span><span>5 Very high</span>
    <span>Cells show scenario IDs.</span>
  </div>
  <h2>Scenario details</h2>
  <table>
    <thead><tr><th>ID</th><th>Scenario</th><th>Impact</th><th>Likelihood</th><th>Risk</th></tr></thead>
    <tbody>${scenarioRows}</tbody>
  </table>
</body>
</html>`;
}
