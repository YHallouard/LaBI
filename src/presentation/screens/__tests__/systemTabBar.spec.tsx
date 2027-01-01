import React from "react";
import { ScrollView } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { ChartScreen } from "../charts/ChartScreen";
import { SearchScreen } from "../charts/SearchScreen";
import { HomeScreen } from "../home/HomeScreen";
import { UploadTabScreen } from "../upload/UploadScreen";

jest.mock("expo-glass-effect", () => ({
  ...jest.requireActual("expo-glass-effect"),
  isLiquidGlassAvailable: () => true,
}));
jest.mock("../../contexts/UseCasesContext", () => ({
  useUseCases: () => ({ bundle: null }),
}));

// Sans cela, la page passe sous l'encoche et sous la barre d'onglets.
it.each([
  ["Home", HomeScreen],
  ["Charts", ChartScreen],
  ["Search", SearchScreen],
  ["Import", UploadTabScreen],
])("%s leaves room for the notch and Apple's tab bar", (_name, Screen) => {
  render(<Screen />);
  expect(
    screen.UNSAFE_getAllByType(ScrollView)[0].props
      .contentInsetAdjustmentBehavior
  ).toBe("automatic");
});
