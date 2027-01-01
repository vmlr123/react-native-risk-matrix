import { Tabs } from "expo-router";

import { ScenarioSetsProvider } from "@/components/RiskMatrix/ScenarioSetsContext";

export default function TabLayout() {
  return (
    <ScenarioSetsProvider>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarIcon: () => null,
          tabBarActiveTintColor: "#047857",
          tabBarInactiveTintColor: "#64748b",
          tabBarStyle: {
            backgroundColor: "#ffffff",
            borderTopColor: "#e2e8f0",
          },
          tabBarHideOnKeyboard: true,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Risk matrix",
          }}
        />
        <Tabs.Screen
          name="saved-sets"
          options={{
            title: "Saved sets",
          }}
        />
        <Tabs.Screen
          name="two"
          options={{
            href: null,
          }}
        />
      </Tabs>
    </ScenarioSetsProvider>
  );
}
