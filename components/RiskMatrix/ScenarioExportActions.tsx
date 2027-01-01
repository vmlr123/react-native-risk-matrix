import { useState } from "react";
import { Pressable, Text, useWindowDimensions, View } from "react-native";

import {
  exportScenarioMatrixCsv,
  exportScenarioMatrixPdf,
} from "./scenario-matrix-export";
import type { RiskScenario } from "./scenario-types";

type ExportFormat = "csv" | "pdf";

export default function ScenarioExportActions({
  title,
  scenarios,
}: {
  title: string;
  scenarios: RiskScenario[];
}) {
  const { width, height } = useWindowDimensions();
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const [error, setError] = useState("");
  const isDisabled = scenarios.length === 0 || exporting !== null;
  const anchor = {
    x: Math.round(width / 2),
    y: Math.round(height / 2),
    width: 1,
    height: 1,
  };

  async function handleExport(format: ExportFormat) {
    if (scenarios.length === 0 || exporting !== null) return;
    setError("");
    setExporting(format);
    try {
      if (format === "csv") {
        await exportScenarioMatrixCsv(title, scenarios, anchor);
      } else {
        await exportScenarioMatrixPdf(title, scenarios, anchor);
      }
    } catch (exportError) {
      setError(
        exportError instanceof Error
          ? exportError.message
          : "An unexpected export error occurred.",
      );
    } finally {
      setExporting(null);
    }
  }

  return (
    <View className="mt-3 w-full flex-row flex-wrap gap-2">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Export ${title} as CSV`}
        disabled={isDisabled}
        onPress={() => void handleExport("csv")}
        className={`min-w-[140px] flex-1 items-center rounded-xl border border-slate-200 bg-white px-4 py-3 ${
          isDisabled ? "opacity-50" : ""
        }`}
      >
        <Text className="font-bold text-slate-700">
          {exporting === "csv" ? "Preparing CSV..." : "Export CSV"}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Export ${title} as PDF`}
        disabled={isDisabled}
        onPress={() => void handleExport("pdf")}
        className={`min-w-[140px] flex-1 items-center rounded-xl border border-slate-200 bg-white px-4 py-3 ${
          isDisabled ? "opacity-50" : ""
        }`}
      >
        <Text className="font-bold text-slate-700">
          {exporting === "pdf" ? "Preparing PDF..." : "Export PDF"}
        </Text>
      </Pressable>
      {error ? (
        <Text
          accessibilityRole="alert"
          className="basis-full text-sm font-semibold text-red-700"
        >
          Export failed: {error}
        </Text>
      ) : null}
    </View>
  );
}
