export type RiskLevel = "Low" | "Medium" | "High";

export const RISK_LEVEL_COLORS: Record<RiskLevel, string> = {
  Low: "#16845b",
  Medium: "#b45309",
  High: "#b42318",
};

export const RISK_LEVEL_BACKGROUND_COLORS: Record<RiskLevel, string> = {
  Low: "#e8f5ed",
  Medium: "#fff3d6",
  High: "#fee8e6",
};

export function getRiskLevel(impact: number, likelihood: number): RiskLevel {
  if (likelihood === 1) {
    return impact === 5 ? "Medium" : "Low";
  }
  if (likelihood === 2) {
    if (impact === 5) return "High";
    return impact >= 3 ? "Medium" : "Low";
  }
  if (likelihood >= 3) {
    if (impact >= 4 || (likelihood === 5 && impact >= 3)) return "High";
    return impact >= 2 ? "Medium" : "Low";
  }
  return "Low";
}
