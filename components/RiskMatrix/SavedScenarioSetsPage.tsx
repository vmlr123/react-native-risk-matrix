import { router } from "expo-router";
import { useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ScenarioExportActions from "./ScenarioExportActions";
import { useScenarioSets } from "./ScenarioSetsContext";
import type { SavedScenarioSet } from "./scenario-types";

type SortMode = "newest" | "oldest" | "name";

const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "name", label: "Name A–Z" },
];

export default function SavedScenarioSetsPage() {
  const {
    scenarios,
    savedSets,
    isLoading,
    isSaving,
    isReady,
    storageError,
    reloadSavedSets,
    saveScenarioSet,
    loadScenarioSet,
    deleteScenarioSet,
  } = useScenarioSets();
  const [setName, setSetName] = useState("");
  const [nameError, setNameError] = useState("");
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("newest");
  const { width } = useWindowDimensions();
  const columnCount = width >= 768 ? 2 : 1;
  const visibleSets = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return savedSets
      .filter((savedSet) => {
        if (!query) return true;
        const searchableText = [
          savedSet.name,
          ...savedSet.scenarios.map((scenario) => scenario.name),
        ]
          .join(" ")
          .toLowerCase();
        return searchableText.includes(query);
      })
      .sort((left, right) => {
        if (sortMode === "name") {
          return left.name.localeCompare(right.name, undefined, {
            sensitivity: "base",
          });
        }
        const dateDifference =
          Date.parse(left.savedAt) - Date.parse(right.savedAt);
        return sortMode === "newest" ? -dateDifference : dateDifference;
      });
  }, [savedSets, searchQuery, sortMode]);

  async function handleSaveSet() {
    const name = setName.trim();
    if (!name) {
      setNameError("Enter a name for this set.");
      return;
    }
    if (name.length > 80) {
      setNameError("Set names must be 80 characters or fewer.");
      return;
    }
    if (scenarios.length === 0) {
      setNameError("Add at least one scenario on the Matrix tab first.");
      return;
    }

    if (await saveScenarioSet(name)) {
      setSetName("");
      setNameError("");
    }
  }

  async function handleDeleteSet(id: string) {
    if (await deleteScenarioSet(id)) {
      setPendingDeleteId(null);
    }
  }

  const header = (
    <View className="mb-5 w-full max-w-5xl self-center">
      <Text className="mb-2 text-xs font-extrabold uppercase tracking-[3px] text-emerald-700">
        Local library
      </Text>
      <Text className="text-3xl font-extrabold tracking-tight text-slate-950">
        Saved sets
      </Text>
      <Text className="mt-2 text-base leading-6 text-slate-500">
        Save and reopen named snapshots of your scenarios on this device.
      </Text>

      <View className="mt-5 rounded-3xl border border-emerald-100 bg-emerald-50 p-5">
        <Text className="text-lg font-extrabold text-slate-950">
          Save current matrix
        </Text>
        <Text className="mt-1 text-sm text-slate-600">
          {scenarios.length} {scenarios.length === 1 ? "scenario" : "scenarios"}{" "}
          will be included.
        </Text>
        <TextInput
          accessibilityLabel="Saved set name"
          value={setName}
          onChangeText={(value) => {
            setSetName(value);
            if (nameError) setNameError("");
          }}
          onSubmitEditing={handleSaveSet}
          returnKeyType="done"
          maxLength={80}
          editable={isReady && !isSaving}
          placeholder="e.g. Q3 maintenance review"
          placeholderTextColor="#94a3b8"
          className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900"
        />
        {nameError ? (
          <Text
            accessibilityRole="alert"
            className="mt-2 text-sm font-semibold text-red-700"
          >
            {nameError}
          </Text>
        ) : null}
        {scenarios.length === 0 ? (
          <Text className="mt-2 text-sm text-slate-500">
            Add scenarios on the Matrix tab before saving a set.
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          disabled={!isReady || isSaving || scenarios.length === 0}
          onPress={handleSaveSet}
          className={`mt-4 items-center rounded-xl bg-emerald-800 px-4 py-3.5 ${
            !isReady || isSaving || scenarios.length === 0 ? "opacity-50" : ""
          }`}
        >
          <Text className="font-extrabold text-white">
            {isSaving ? "Saving..." : "Save scenario set"}
          </Text>
        </Pressable>
      </View>

      {storageError ? (
        <View
          accessibilityRole="alert"
          className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4"
        >
          <Text className="font-bold text-red-900">{storageError}</Text>
          {!isReady ? (
            <Pressable
              accessibilityRole="button"
              disabled={isLoading}
              onPress={() => void reloadSavedSets()}
              className="mt-3 self-start rounded-lg bg-red-800 px-4 py-2"
            >
              <Text className="font-bold text-white">
                {isLoading ? "Retrying..." : "Retry loading"}
              </Text>
            </Pressable>
          ) : (
            <Text className="mt-2 text-sm text-red-800">
              No changes were saved. You can try the action again.
            </Text>
          )}
        </View>
      ) : null}

      {savedSets.length > 0 ? (
        <View className="mt-6 gap-3">
          <TextInput
            accessibilityLabel="Filter saved sets by set or scenario name"
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search saved sets or scenarios"
            placeholderTextColor="#94a3b8"
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900"
          />
          <View className="flex-row flex-wrap gap-2">
            {SORT_OPTIONS.map((option) => {
              const selected = sortMode === option.value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setSortMode(option.value)}
                  className={`rounded-full px-4 py-2 ${
                    selected ? "bg-slate-900" : "bg-white"
                  }`}
                >
                  <Text
                    className={`text-sm font-bold ${
                      selected ? "text-white" : "text-slate-600"
                    }`}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      <View className="mb-2 mt-7">
        <Text className="text-xl font-extrabold text-slate-950">
          Your saved sets
        </Text>
        <Text className="mt-1 text-sm text-slate-500">
          {isLoading
            ? "Loading saved sets..."
            : savedSets.length === 0
              ? "0 sets stored on this device."
              : `${visibleSets.length} of ${savedSets.length} sets shown.`}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <FlatList
        key={columnCount}
        data={visibleSets}
        numColumns={columnCount}
        columnWrapperStyle={columnCount === 2 ? { gap: 12 } : undefined}
        keyExtractor={(set) => set.id}
        ListHeaderComponent={header}
        ListEmptyComponent={
          !isLoading && isReady ? (
            <View className="w-full max-w-5xl self-center rounded-2xl border border-dashed border-slate-200 bg-white p-5">
              <Text className="font-bold text-slate-800">
                {savedSets.length === 0
                  ? "No saved sets yet"
                  : "No matching saved sets"}
              </Text>
              <Text className="mt-1 text-sm text-slate-500">
                {savedSets.length === 0
                  ? "Save your current matrix to keep a reusable snapshot."
                  : "Try a different search term or sort order."}
              </Text>
            </View>
          ) : undefined
        }
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 40,
        }}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item: savedSet }: { item: SavedScenarioSet }) => (
          <View
            className={`mb-3 rounded-2xl border border-slate-100 bg-white p-4 ${
              columnCount === 1 ? "w-full max-w-3xl self-center" : "flex-1"
            }`}
          >
            <Text className="text-base font-extrabold text-slate-950">
              {savedSet.name}
            </Text>
            <Text className="mt-1 text-sm text-slate-500">
              {savedSet.scenarios.length}{" "}
              {savedSet.scenarios.length === 1 ? "scenario" : "scenarios"} ·{" "}
              Saved {new Date(savedSet.savedAt).toLocaleDateString()}
            </Text>
            {pendingDeleteId === savedSet.id ? (
              <View className="mt-4 rounded-xl border border-red-100 bg-red-50 p-3">
                <Text className="font-semibold text-red-900">
                  Delete “{savedSet.name}”?
                </Text>
                <View className="mt-3 flex-row gap-2">
                  <Pressable
                    accessibilityRole="button"
                    disabled={isSaving}
                    onPress={() => setPendingDeleteId(null)}
                    className="flex-1 items-center rounded-xl border border-slate-200 bg-white px-3 py-3"
                  >
                    <Text className="font-bold text-slate-600">Keep set</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    disabled={isSaving}
                    onPress={() => void handleDeleteSet(savedSet.id)}
                    className="flex-1 items-center rounded-xl bg-red-700 px-3 py-3"
                  >
                    <Text className="font-bold text-white">
                      {isSaving ? "Deleting..." : "Delete"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View className="mt-4 flex-row gap-2">
                <Pressable
                  accessibilityRole="button"
                  disabled={!isReady || isSaving}
                  onPress={() => {
                    if (loadScenarioSet(savedSet.id)) router.navigate("/");
                  }}
                  className="flex-1 items-center rounded-xl bg-slate-900 px-3 py-3"
                >
                  <Text className="font-bold text-white">Load matrix</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  disabled={isSaving}
                  onPress={() => setPendingDeleteId(savedSet.id)}
                  className="items-center rounded-xl border border-red-200 bg-red-50 px-4 py-3"
                >
                  <Text className="font-bold text-red-700">Delete</Text>
                </Pressable>
              </View>
            )}
            <ScenarioExportActions
              title={savedSet.name}
              scenarios={savedSet.scenarios}
            />
          </View>
        )}
      />
    </SafeAreaView>
  );
}
