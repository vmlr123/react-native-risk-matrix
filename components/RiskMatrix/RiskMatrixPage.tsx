import { useState } from "react";
import {
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useScenarioSets } from "./ScenarioSetsContext";
import type { RiskScenario } from "./scenario-types";

type RiskLevel = "Low" | "Medium" | "High";

const LEVELS = ["Very low", "Low", "Medium", "High", "Very high"];

const LEVEL_COLORS: Record<RiskLevel, string> = {
  Low: "#16845b",
  Medium: "#b45309",
  High: "#b42318",
};

function getRiskLevel(impact: number, likelihood: number): RiskLevel {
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

function LevelPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <View className="gap-2">
      <Text className="text-xs font-bold uppercase tracking-widest text-slate-500">
        {label}
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {LEVELS.map((level, index) => {
          const levelValue = index + 1;
          const selected = value === levelValue;
          return (
            <Pressable
              key={level}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${label}: ${level}`}
              onPress={() => onChange(levelValue)}
              className={`min-w-[42px] items-center rounded-xl px-3 py-2 ${
                selected ? "bg-slate-900" : "bg-slate-100"
              }`}
            >
              <Text
                className={`text-sm font-bold ${
                  selected ? "text-white" : "text-slate-600"
                }`}
              >
                {levelValue}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text className="text-sm text-slate-500">{LEVELS[value - 1]}</Text>
    </View>
  );
}

function RiskBadge({ level }: { level: RiskLevel }) {
  return (
    <View
      className="rounded-full px-3 py-1"
      style={{ backgroundColor: `${LEVEL_COLORS[level]}18` }}
    >
      <Text
        className="text-xs font-extrabold uppercase tracking-wider"
        style={{ color: LEVEL_COLORS[level] }}
      >
        {level} risk
      </Text>
    </View>
  );
}

export default function RiskMatrixPage() {
  const {
    scenarios,
    setScenarios,
    selectedScenarioId: selectedId,
    setSelectedScenarioId: setSelectedId,
  } = useScenarioSets();
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newImpact, setNewImpact] = useState(3);
  const [newLikelihood, setNewLikelihood] = useState(2);
  const [formError, setFormError] = useState("");
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [nameError, setNameError] = useState("");
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

  const selectedScenario = scenarios.find(
    (scenario) => scenario.id === selectedId,
  );
  const riskCounts = scenarios.reduce(
    (counts, scenario) => {
      counts[getRiskLevel(scenario.impact, scenario.likelihood)] += 1;
      return counts;
    },
    { Low: 0, Medium: 0, High: 0 },
  );

  function updateScenario(id: number, changes: Partial<RiskScenario>) {
    setScenarios((current) =>
      current.map((scenario) =>
        scenario.id === id ? { ...scenario, ...changes } : scenario,
      ),
    );
  }

  function selectScenario(id: number) {
    setSelectedId(id);
    setIsEditingName(false);
    setNameError("");
    setPendingDeleteId(null);
  }

  function saveScenarioName() {
    if (!selectedScenario) return;
    const name = nameDraft.trim();
    if (!name) {
      setNameError("Enter a name for this scenario.");
      return;
    }

    updateScenario(selectedScenario.id, { name });
    setIsEditingName(false);
    setNameError("");
  }

  function removeScenario(id: number) {
    const remaining = scenarios.filter((scenario) => scenario.id !== id);
    setScenarios(remaining);
    if (selectedId === id) {
      setSelectedId(remaining[0]?.id ?? null);
    }
    setPendingDeleteId(null);
    setIsEditingName(false);
    setNameError("");
  }

  function addScenario() {
    const name = newName.trim();
    if (!name) {
      setFormError("Enter a name for this scenario.");
      return;
    }

    const scenario = {
      id:
        scenarios.reduce((maxId, current) => Math.max(maxId, current.id), 0) +
        1,
      name,
      impact: newImpact,
      likelihood: newLikelihood,
    };
    setScenarios((current) => [...current, scenario]);
    setSelectedId(scenario.id);
    setNewName("");
    setNewImpact(3);
    setNewLikelihood(2);
    setFormError("");
    setIsAdding(false);
    setIsEditingName(false);
    setPendingDeleteId(null);
  }

  const header = (
    <View className="w-full max-w-2xl self-center">
      <View className="mb-6 flex-row items-start justify-between gap-4">
        <View className="flex-1">
          <Text className="mb-2 text-xs font-extrabold uppercase tracking-[3px] text-emerald-700">
            Operational safety
          </Text>
          <Text className="text-3xl font-extrabold tracking-tight text-slate-950">
            Risk matrix
          </Text>
          <Text className="mt-2 text-base leading-6 text-slate-500">
            Map impact and likelihood to see where attention is needed.
          </Text>
        </View>
      </View>

      <View className="mb-5 flex-row gap-3">
        <View className="flex-1 rounded-2xl border border-slate-100 bg-white p-4">
          <Text className="text-2xl font-extrabold text-slate-950">
            {scenarios.length}
          </Text>
          <Text className="mt-1 text-xs font-bold uppercase tracking-wider text-slate-500">
            Scenarios
          </Text>
        </View>
        <View className="flex-1 rounded-2xl border border-red-100 bg-red-50 p-4">
          <Text className="text-2xl font-extrabold text-red-800">
            {riskCounts.High}
          </Text>
          <Text className="mt-1 text-xs font-bold uppercase tracking-wider text-red-700">
            High risk
          </Text>
        </View>
        <View className="flex-1 rounded-2xl border border-amber-100 bg-amber-50 p-4">
          <Text className="text-2xl font-extrabold text-amber-800">
            {riskCounts.Medium}
          </Text>
          <Text className="mt-1 text-xs font-bold uppercase tracking-wider text-amber-700">
            Medium
          </Text>
        </View>
      </View>

      <View className="mb-5 rounded-3xl border border-slate-100 bg-white p-4 shadow-sm">
        <View className="mb-4 flex-row items-center justify-between">
          <View>
            <Text className="text-lg font-extrabold text-slate-950">
              Exposure map
            </Text>
            <Text className="mt-1 text-sm text-slate-500">
              {selectedScenario
                ? "Tap a cell to move the selected scenario."
                : "Add a scenario to start mapping risk."}
            </Text>
          </View>
          <View className="flex-row gap-2">
            {(["Low", "Medium", "High"] as RiskLevel[]).map((level) => (
              <View key={level} className="items-center gap-1">
                <View
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: LEVEL_COLORS[level] }}
                />
                <Text className="text-[9px] font-bold text-slate-500">
                  {level}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <Text className="mb-2 ml-7 text-[10px] font-extrabold uppercase tracking-[2px] text-slate-400">
          Likelihood
        </Text>
        {[5, 4, 3, 2, 1].map((likelihood) => (
          <View key={likelihood} className="mb-1.5 flex-row items-center gap-1.5">
            <Text className="w-5 text-center text-xs font-bold text-slate-500">
              {likelihood}
            </Text>
            <View className="flex-1 flex-row gap-1.5">
              {[1, 2, 3, 4, 5].map((impact) => {
                const cellScenarios = scenarios.filter(
                  (scenario) =>
                    scenario.impact === impact &&
                    scenario.likelihood === likelihood,
                );
                const cellLevel = getRiskLevel(impact, likelihood);
                const isSelected = cellScenarios.some(
                  (scenario) => scenario.id === selectedId,
                );
                return (
                  <Pressable
                    key={impact}
                    accessibilityRole="button"
                    accessibilityLabel={`Impact ${LEVELS[impact - 1]}, likelihood ${LEVELS[likelihood - 1]}, ${cellScenarios.length} scenarios`}
                    accessibilityHint={
                      selectedScenario
                        ? "Move the selected scenario to this cell"
                        : "Add a scenario first"
                    }
                    disabled={!selectedScenario}
                    onPress={() => {
                      if (selectedScenario) {
                        updateScenario(selectedScenario.id, {
                          impact,
                          likelihood,
                        });
                      }
                    }}
                    className="aspect-square flex-1 items-center justify-center rounded-xl border p-1"
                    style={{
                      backgroundColor:
                        cellLevel === "Low"
                          ? "#e8f5ed"
                          : cellLevel === "Medium"
                            ? "#fff3d6"
                            : "#fee8e6",
                      borderColor: isSelected ? "#0f172a" : "transparent",
                      borderWidth: isSelected ? 2 : 1,
                    }}
                  >
                    {cellScenarios.length > 0 ? (
                      <View className="flex-row flex-wrap justify-center gap-0.5">
                        {cellScenarios.map((scenario) => (
                          <View
                            key={scenario.id}
                            className={`min-w-[20px] items-center rounded-md px-1 py-0.5 ${
                              scenario.id === selectedId
                                ? "bg-slate-900"
                                : "bg-white/80"
                            }`}
                          >
                            <Text
                              className={`text-[9px] font-extrabold ${
                                scenario.id === selectedId
                                  ? "text-white"
                                  : "text-slate-700"
                              }`}
                            >
                              {scenario.id}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ) : (
                      <View className="h-1.5 w-1.5 rounded-full bg-slate-400/30" />
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
        <View className="ml-[26px] mt-1.5 flex-row justify-between">
          {[1, 2, 3, 4, 5].map((impact) => (
            <Text
              key={impact}
              className="flex-1 text-center text-xs font-bold text-slate-500"
            >
              {impact}
            </Text>
          ))}
        </View>
        <Text className="mt-2 text-center text-[10px] font-extrabold uppercase tracking-[2px] text-slate-400">
          Impact
        </Text>
        <View className="mt-3 flex-row justify-between border-t border-slate-100 pt-3">
          <Text className="text-[10px] text-slate-400">1 Very low</Text>
          <Text className="text-[10px] text-slate-400">5 Very high</Text>
        </View>
      </View>

      {selectedScenario && (
        <View className="mb-5 rounded-3xl border border-slate-100 bg-white p-5">
          <View className="mb-4 flex-row items-center justify-between gap-3">
            <View className="flex-1">
              <Text className="text-xs font-bold uppercase tracking-widest text-slate-400">
                Selected scenario {selectedScenario.id}
              </Text>
              {isEditingName ? (
                <TextInput
                  accessibilityLabel="Edit scenario name"
                  value={nameDraft}
                  onChangeText={(value) => {
                    setNameDraft(value);
                    if (nameError) setNameError("");
                  }}
                  onSubmitEditing={saveScenarioName}
                  returnKeyType="done"
                  maxLength={80}
                  placeholder="Scenario name"
                  placeholderTextColor="#94a3b8"
                  className="mt-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base text-slate-900"
                />
              ) : (
                <Text className="mt-1 text-lg font-extrabold text-slate-950">
                  {selectedScenario.name}
                </Text>
              )}
            </View>
            <RiskBadge
              level={getRiskLevel(
                selectedScenario.impact,
                selectedScenario.likelihood,
              )}
            />
          </View>
          {isEditingName ? (
            <View className="mb-5">
              {nameError ? (
                <Text
                  accessibilityRole="alert"
                  className="mb-3 text-sm font-semibold text-red-700"
                >
                  {nameError}
                </Text>
              ) : null}
              <View className="flex-row gap-2">
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setIsEditingName(false);
                    setNameError("");
                  }}
                  className="flex-1 items-center rounded-xl border border-slate-200 px-3 py-3"
                >
                  <Text className="font-bold text-slate-600">Cancel</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={saveScenarioName}
                  className="flex-1 items-center rounded-xl bg-slate-900 px-3 py-3"
                >
                  <Text className="font-bold text-white">Save name</Text>
                </Pressable>
              </View>
            </View>
          ) : pendingDeleteId === selectedScenario.id ? (
            <View className="mb-5 rounded-2xl border border-red-100 bg-red-50 p-4">
              <Text className="font-bold text-red-900">
                Remove “{selectedScenario.name}”?
              </Text>
              <Text className="mt-1 text-sm text-red-700">
                This scenario will be removed from the matrix.
              </Text>
              <View className="mt-3 flex-row gap-2">
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setPendingDeleteId(null)}
                  className="flex-1 items-center rounded-xl border border-red-200 bg-white px-3 py-3"
                >
                  <Text className="font-bold text-slate-600">Keep scenario</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => removeScenario(selectedScenario.id)}
                  className="flex-1 items-center rounded-xl bg-red-700 px-3 py-3"
                >
                  <Text className="font-bold text-white">Remove</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View className="mb-5 flex-row gap-2">
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setNameDraft(selectedScenario.name);
                  setNameError("");
                  setIsEditingName(true);
                  setPendingDeleteId(null);
                }}
                className="flex-1 items-center rounded-xl border border-slate-200 px-3 py-3"
              >
                <Text className="font-bold text-slate-600">Rename</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setPendingDeleteId(selectedScenario.id)}
                className="flex-1 items-center rounded-xl border border-red-200 bg-red-50 px-3 py-3"
              >
                <Text className="font-bold text-red-700">Remove</Text>
              </Pressable>
            </View>
          )}
          <View className="gap-5">
            <LevelPicker
              label="Impact"
              value={selectedScenario.impact}
              onChange={(impact) =>
                updateScenario(selectedScenario.id, { impact })
              }
            />
            <LevelPicker
              label="Likelihood"
              value={selectedScenario.likelihood}
              onChange={(likelihood) =>
                updateScenario(selectedScenario.id, { likelihood })
              }
            />
          </View>
        </View>
      )}

      <View className="mb-3 flex-row items-center justify-between">
        <View>
          <Text className="text-xl font-extrabold text-slate-950">
            Scenarios
          </Text>
          <Text className="mt-1 text-sm text-slate-500">
            Select one to edit its position on the matrix.
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isAdding ? "Cancel adding scenario" : "Add scenario"}
          onPress={() => {
            setIsAdding((current) => !current);
            setFormError("");
          }}
          className="rounded-xl bg-emerald-700 px-4 py-3"
        >
          <Text className="font-extrabold text-white">
            {isAdding ? "Cancel" : "+ Add"}
          </Text>
        </Pressable>
      </View>

      {isAdding && (
        <View className="mb-4 gap-4 rounded-3xl border border-emerald-100 bg-emerald-50 p-5">
          <Text className="text-base font-extrabold text-slate-950">
            New scenario
          </Text>
          <TextInput
            accessibilityLabel="Scenario name"
            value={newName}
            onChangeText={(value) => {
              setNewName(value);
              if (formError) setFormError("");
            }}
            onSubmitEditing={addScenario}
            returnKeyType="done"
            maxLength={80}
            placeholder="e.g. Pump seal failure"
            placeholderTextColor="#94a3b8"
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900"
          />
          {formError ? (
            <Text accessibilityRole="alert" className="text-sm font-semibold text-red-700">
              {formError}
            </Text>
          ) : null}
          <LevelPicker
            label="Impact"
            value={newImpact}
            onChange={setNewImpact}
          />
          <LevelPicker
            label="Likelihood"
            value={newLikelihood}
            onChange={setNewLikelihood}
          />
          <Pressable
            accessibilityRole="button"
            onPress={addScenario}
            className="items-center rounded-xl bg-slate-900 px-4 py-3.5"
          >
            <Text className="font-extrabold text-white">Save scenario</Text>
          </Pressable>
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <FlatList
        data={scenarios}
        extraData={{
          selectedId,
          isAdding,
          newName,
          newImpact,
          newLikelihood,
          formError,
        }}
        keyExtractor={(scenario) => String(scenario.id)}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View className="w-full max-w-2xl self-center rounded-2xl border border-dashed border-slate-200 bg-white p-5">
            <Text className="font-bold text-slate-800">No scenarios yet</Text>
            <Text className="mt-1 text-sm text-slate-500">
              Add a scenario to begin assessing risk.
            </Text>
          </View>
        }
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 40,
        }}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item: scenario }) => {
          const level = getRiskLevel(scenario.impact, scenario.likelihood);
          const selected = scenario.id === selectedId;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => selectScenario(scenario.id)}
              className={`mb-2 flex-row items-center gap-3 rounded-2xl border p-4 ${
                selected
                  ? "border-slate-900 bg-white"
                  : "border-slate-100 bg-white"
              }`}
            >
              <View
                className="h-10 w-10 items-center justify-center rounded-xl"
                style={{ backgroundColor: `${LEVEL_COLORS[level]}18` }}
              >
                <Text
                  className="text-sm font-extrabold"
                  style={{ color: LEVEL_COLORS[level] }}
                >
                  {scenario.id}
                </Text>
              </View>
              <View className="min-w-0 flex-1">
                <Text className="font-bold text-slate-900" numberOfLines={1}>
                  {scenario.name}
                </Text>
                <Text className="mt-1 text-xs text-slate-500">
                  Impact {scenario.impact} · Likelihood {scenario.likelihood}
                </Text>
              </View>
              <RiskBadge level={level} />
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}
