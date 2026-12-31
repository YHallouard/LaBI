import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import { PillTabBar } from "../PillTabs";
import { SystemTabs } from "../SystemTabs";
import { en } from "../../i18n/en";

const mockTrigger = jest.fn();
const mockTabs = jest.fn();
jest.mock("expo-router/native-tabs", () => {
  const NativeTabs = (props: { children: React.ReactNode }) => {
    mockTabs(props);
    return props.children;
  };
  const Trigger = (props: { children: React.ReactNode }) => {
    mockTrigger(props);
    return props.children;
  };
  Trigger.Icon = () => null;
  Trigger.Label = () => null;
  NativeTabs.Trigger = Trigger;
  return { NativeTabs };
});

describe("SystemTabs", () => {
  it("lets iOS shrink the bar and places the search apart", () => {
    render(<SystemTabs />);
    expect(mockTabs).toHaveBeenCalledWith(
      expect.objectContaining({ minimizeBehavior: "onScrollDown" })
    );
    expect(
      mockTrigger.mock.calls.map(([{ name, role }]) => [name, role])
    ).toEqual([
      ["index", undefined],
      ["charts", undefined],
      ["import", undefined],
      ["search", "search"],
    ]);
  });
});

describe("PillTabBar", () => {
  const routes = ["index", "charts", "search", "import"].map((name) => ({
    key: `${name}-1`,
    name,
  }));
  const renderBar = (index = 0, defaultPrevented = false) => {
    const navigateToTab = jest.fn();
    render(
      <PillTabBar
        state={{ index, routes }}
        emitter={{ emit: () => ({ defaultPrevented }) }}
        navigateToTab={navigateToTab}
      />
    );
    return navigateToTab;
  };

  it("opens a tab and the search", () => {
    const navigateToTab = renderBar();
    fireEvent.press(screen.getByText(en.tabs.charts));
    fireEvent.press(screen.getByLabelText(en.tabs.search));
    expect(navigateToTab.mock.calls).toEqual([["charts-1"], ["search-1"]]);
  });

  it("stays on the current tab", () => {
    const navigateToTab = renderBar(1);
    fireEvent.press(screen.getByText(en.tabs.charts));
    expect(navigateToTab).not.toHaveBeenCalled();
  });

  it("opens the import window with the + button", () => {
    renderBar();
    fireEvent.press(screen.getByLabelText(en.tabs.upload));
    expect(router.push).toHaveBeenCalledWith("/upload");
  });
});
