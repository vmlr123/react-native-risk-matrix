export type RiskScenario = {
  id: number;
  name: string;
  impact: number;
  likelihood: number;
};

export type SavedScenarioSet = {
  id: string;
  name: string;
  savedAt: string;
  scenarios: RiskScenario[];
};
