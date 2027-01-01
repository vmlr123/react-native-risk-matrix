import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

import type { RiskScenario, SavedScenarioSet } from "./scenario-types";

const STORAGE_KEY = "risk-matrix:saved-scenario-sets:v1";

type ScenarioSetsContextValue = {
  scenarios: RiskScenario[];
  setScenarios: Dispatch<SetStateAction<RiskScenario[]>>;
  selectedScenarioId: number | null;
  setSelectedScenarioId: Dispatch<SetStateAction<number | null>>;
  savedSets: SavedScenarioSet[];
  isLoading: boolean;
  isSaving: boolean;
  isReady: boolean;
  storageError: string | null;
  reloadSavedSets: () => Promise<void>;
  saveScenarioSet: (name: string) => Promise<boolean>;
  loadScenarioSet: (id: string) => boolean;
  deleteScenarioSet: (id: string) => Promise<boolean>;
};

const ScenarioSetsContext = createContext<ScenarioSetsContextValue | null>(
  null,
);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isRiskScenario(value: unknown): value is RiskScenario {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "number" &&
    Number.isSafeInteger(value.id) &&
    value.id > 0 &&
    typeof value.name === "string" &&
    value.name.trim().length > 0 &&
    value.name.trim() === value.name &&
    value.name.length <= 80 &&
    typeof value.impact === "number" &&
    Number.isInteger(value.impact) &&
    value.impact >= 1 &&
    value.impact <= 5 &&
    typeof value.likelihood === "number" &&
    Number.isInteger(value.likelihood) &&
    value.likelihood >= 1 &&
    value.likelihood <= 5
  );
}

function parseSavedSets(serialized: string | null): SavedScenarioSet[] {
  if (serialized === null) return [];

  const data: unknown = JSON.parse(serialized);
  if (!isRecord(data) || data.version !== 1 || !Array.isArray(data.sets)) {
    throw new Error("Saved scenario data has an unsupported format.");
  }

  const setIds = new Set<string>();
  return data.sets.map((value): SavedScenarioSet => {
    if (
      !isRecord(value) ||
      typeof value.id !== "string" ||
      !value.id.trim() ||
      typeof value.name !== "string" ||
      !value.name.trim() ||
      value.name.trim() !== value.name ||
      value.name.length > 80 ||
      typeof value.savedAt !== "string" ||
      Number.isNaN(Date.parse(value.savedAt)) ||
      !Array.isArray(value.scenarios) ||
      value.scenarios.length === 0
    ) {
      throw new Error("Saved scenario data is invalid.");
    }

    if (setIds.has(value.id)) {
      throw new Error("Saved scenario data contains duplicate set IDs.");
    }
    setIds.add(value.id);

    const scenarioIds = new Set<number>();
    const scenarios: RiskScenario[] = [];
    for (const scenario of value.scenarios) {
      if (!isRiskScenario(scenario)) {
        throw new Error("Saved scenario data is invalid.");
      }
      if (scenarioIds.has(scenario.id)) {
        throw new Error("A saved set contains duplicate scenario IDs.");
      }
      scenarioIds.add(scenario.id);
      scenarios.push({ ...scenario });
    }

    return {
      id: value.id,
      name: value.name,
      savedAt: value.savedAt,
      scenarios,
    };
  });
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unknown storage error.";
}

function createSetId(existingSets: SavedScenarioSet[]): string {
  const base = `set-${Date.now().toString(36)}`;
  const existingIds = new Set(existingSets.map((set) => set.id));
  let id = base;
  let suffix = 1;
  while (existingIds.has(id)) {
    id = `${base}-${suffix}`;
    suffix += 1;
  }
  return id;
}

export function ScenarioSetsProvider({ children }: { children: ReactNode }) {
  const [scenarios, setScenarios] = useState<RiskScenario[]>([]);
  const [selectedScenarioId, setSelectedScenarioId] = useState<number | null>(
    null,
  );
  const [savedSets, setSavedSets] = useState<SavedScenarioSet[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const savedSetsRef = useRef<SavedScenarioSet[]>([]);
  const isSavingRef = useRef(false);

  const readSavedSets = useCallback(async () => {
    const storedValue = await AsyncStorage.getItem(STORAGE_KEY);
    return parseSavedSets(storedValue);
  }, []);

  const reloadSavedSets = useCallback(async () => {
    setIsLoading(true);
    setStorageError(null);
    setIsReady(false);
    try {
      const loadedSets = await readSavedSets();
      savedSetsRef.current = loadedSets;
      setSavedSets(loadedSets);
      setIsReady(true);
    } catch (error) {
      setStorageError(`Could not load saved sets: ${getErrorMessage(error)}`);
    } finally {
      setIsLoading(false);
    }
  }, [readSavedSets]);

  useEffect(() => {
    let isMounted = true;
    void readSavedSets()
      .then((loadedSets) => {
        if (!isMounted) return;
        savedSetsRef.current = loadedSets;
        setSavedSets(loadedSets);
        setIsReady(true);
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setStorageError(
            `Could not load saved sets: ${getErrorMessage(error)}`,
          );
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [readSavedSets]);

  const persistSavedSets = useCallback(
    async (nextSets: SavedScenarioSet[]) => {
      if (!isReady || isSavingRef.current) return false;
      isSavingRef.current = true;
      setIsSaving(true);
      setStorageError(null);
      try {
        await AsyncStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ version: 1, sets: nextSets }),
        );
        savedSetsRef.current = nextSets;
        setSavedSets(nextSets);
        return true;
      } catch (error) {
        setStorageError(`Could not save changes: ${getErrorMessage(error)}`);
        return false;
      } finally {
        isSavingRef.current = false;
        setIsSaving(false);
      }
    },
    [isReady],
  );

  const saveScenarioSet = useCallback(
    async (name: string) => {
      const normalizedName = name.trim();
      if (
        !isReady ||
        !normalizedName ||
        normalizedName.length > 80 ||
        scenarios.length === 0
      ) {
        return false;
      }

      const nextSet: SavedScenarioSet = {
        id: createSetId(savedSetsRef.current),
        name: normalizedName,
        savedAt: new Date().toISOString(),
        scenarios: scenarios.map((scenario) => ({ ...scenario })),
      };
      return persistSavedSets([...savedSetsRef.current, nextSet]);
    },
    [isReady, persistSavedSets, scenarios],
  );

  const loadScenarioSet = useCallback(
    (id: string) => {
      if (!isReady) return false;
      const savedSet = savedSetsRef.current.find((set) => set.id === id);
      if (!savedSet) return false;
      const loadedScenarios = savedSet.scenarios.map((scenario) => ({
        ...scenario,
      }));
      setScenarios(loadedScenarios);
      setSelectedScenarioId(loadedScenarios[0]?.id ?? null);
      return true;
    },
    [isReady],
  );

  const deleteScenarioSet = useCallback(
    async (id: string) => {
      if (!savedSetsRef.current.some((set) => set.id === id)) return false;
      const nextSets = savedSetsRef.current.filter((set) => set.id !== id);
      return persistSavedSets(nextSets);
    },
    [persistSavedSets],
  );

  const value = useMemo(
    () => ({
      scenarios,
      setScenarios,
      selectedScenarioId,
      setSelectedScenarioId,
      savedSets,
      isLoading,
      isSaving,
      isReady,
      storageError,
      reloadSavedSets,
      saveScenarioSet,
      loadScenarioSet,
      deleteScenarioSet,
    }),
    [
      scenarios,
      selectedScenarioId,
      savedSets,
      isLoading,
      isSaving,
      isReady,
      storageError,
      reloadSavedSets,
      saveScenarioSet,
      loadScenarioSet,
      deleteScenarioSet,
    ],
  );

  return (
    <ScenarioSetsContext.Provider value={value}>
      {children}
    </ScenarioSetsContext.Provider>
  );
}

export function useScenarioSets() {
  const context = useContext(ScenarioSetsContext);
  if (!context) {
    throw new Error(
      "useScenarioSets must be used within ScenarioSetsProvider.",
    );
  }
  return context;
}
