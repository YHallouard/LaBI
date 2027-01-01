import React from "react";
import { Dimensions, Platform, StyleSheet, Text, View } from "react-native";
import { act, render, screen } from "@testing-library/react-native";
import { en } from "../../i18n/en";
import { CardRow, toRows } from "../../layout/CardRow";
import { PillTabBar } from "../../navigation/PillTabs";
import { SystemTabs } from "../../navigation/SystemTabs";
import { SIDE_BAR_WIDTH, useTabColumns } from "../../navigation/tabs";

const mockTabs = jest.fn();
jest.mock("expo-router/native-tabs", () => {
  const Trigger = () => null;
  Trigger.Icon = () => null;
  Trigger.Label = () => null;
  const NativeTabs = (props: object) => {
    mockTabs(props);
    return null;
  };
  NativeTabs.Trigger = Trigger;
  return { NativeTabs };
});

const initial = Dimensions.get("window");
const setWidth = (width: number) =>
  act(() => Dimensions.set({ window: { ...initial, width } }));
afterEach(() => setWidth(initial.width));

const bar = (
  <PillTabBar
    state={{
      index: 0,
      routes: ["index", "charts", "search"].map((name) => ({
        key: name,
        name,
      })),
    }}
    emitter={{ emit: () => ({ defaultPrevented: false }) }}
    navigateToTab={jest.fn()}
  />
);
const barStyle = () =>
  StyleSheet.flatten(screen.UNSAFE_getAllByType(View)[0].props.style);

it("moves our bar to the side when the window widens, and back", () => {
  setWidth(390);
  render(bar);
  expect(barStyle()).toMatchObject({ position: "absolute", left: 18 });

  setWidth(800);
  expect(barStyle().position).toBeUndefined();
  expect(barStyle().width).toBe(SIDE_BAR_WIDTH);
  expect(screen.getByText(en.tabs.charts)).toBeTruthy();
  expect(screen.getByLabelText(en.tabs.search)).toBeTruthy();
  expect(screen.getByLabelText(en.tabs.upload)).toBeTruthy();

  setWidth(390);
  expect(barStyle().position).toBe("absolute");
});

it.each([
  [390, 1],
  [700, 1],
  [800, 2],
])("shows the cards of a %i-point window in %i column(s)", (width, columns) => {
  let found = 0;
  const Probe = () => {
    found = useTabColumns();
    return null;
  };
  setWidth(width);
  render(<Probe />);
  expect(found).toBe(columns);
});

it("keeps the last card as wide as the others", () => {
  expect(toRows(["a", "b", "c"], 2)).toEqual([["a", "b"], ["c"]]);
  expect(toRows([], 2)).toEqual([]);
  render(<CardRow columns={2}>{[<Text key="c">c</Text>]}</CardRow>);
  expect(screen.toJSON()).toMatchObject({
    children: [
      { props: { style: { flex: 1 } } },
      { props: { style: { flex: 1 } }, children: null },
    ],
  });
});

it.each([true, false])(
  "offers Apple's side menu on iPad only (%s)",
  (isPad) => {
    const platform = jest
      .spyOn(Platform as unknown as { isPad: boolean }, "isPad", "get")
      .mockReturnValue(isPad);
    render(<SystemTabs />);
    expect(mockTabs).toHaveBeenLastCalledWith(
      expect.objectContaining({ sidebarAdaptable: isPad })
    );
    platform.mockRestore();
  }
);
