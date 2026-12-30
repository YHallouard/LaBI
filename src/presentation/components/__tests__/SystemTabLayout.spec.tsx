import React from "react";
import { act, fireEvent, render } from "@testing-library/react-native";
import { Text } from "react-native";
import {
  TabBarProvider,
  useTabBarControls,
} from "../../contexts/TabBarContext";
import { SystemTabLayout } from "../SystemTabLayout";

type ScreenOptions = {
  tabBarStyle?: { display: string };
  tabBarMinimizeBehavior: string;
  bottomAccessory?: (options: { placement: string }) => React.ReactElement;
};

let mockOptions: ScreenOptions;

jest.mock("@react-navigation/bottom-tabs/unstable", () => ({
  createNativeBottomTabNavigator: () => ({
    Navigator: ({ screenOptions }: { screenOptions: ScreenOptions }) => {
      mockOptions = screenOptions;
      return null;
    },
    Screen: () => null,
  }),
}));

let controls: ReturnType<typeof useTabBarControls>;
const Controls = () => {
  controls = useTabBarControls();
  return null;
};
const Stack = () => <Text>stack</Text>;

const renderLayout = () =>
  render(
    <TabBarProvider>
      <Controls />
      <SystemTabLayout
        homeStack={Stack}
        uploadStack={Stack}
        chartStack={Stack}
      />
    </TabBarProvider>
  );

describe("SystemTabLayout", () => {
  it("minimizes on scroll and shows no accessory by default", () => {
    renderLayout();

    expect(mockOptions.tabBarMinimizeBehavior).toBe("onScrollDown");
    expect(mockOptions.bottomAccessory).toBeUndefined();
  });

  it("gives the accessory of the current screen to the system", () => {
    const onPress = jest.fn();
    renderLayout();

    act(() =>
      controls.setAccessory("details", {
        kind: "actions",
        actions: [{ key: "edit", label: "Edit", icon: "pencil", onPress }],
      })
    );
    const regular = render(
      mockOptions.bottomAccessory?.({ placement: "regular" }) ?? <></>
    );
    fireEvent.press(regular.getByText("Edit"));
    expect(onPress).toHaveBeenCalledTimes(1);

    const inline = render(
      mockOptions.bottomAccessory?.({ placement: "inline" }) ?? <></>
    );
    expect(inline.queryByText("Edit")).toBeNull();
    expect(inline.getByLabelText("Edit")).toBeTruthy();
  });

  it("hides the bar and its accessory together", () => {
    renderLayout();

    act(() => {
      controls.setAccessory("charts", { kind: "segments", segments: [] });
      controls.hideTabBar();
    });

    expect(mockOptions.tabBarStyle).toEqual({ display: "none" });
    expect(mockOptions.bottomAccessory).toBeUndefined();
  });
});
