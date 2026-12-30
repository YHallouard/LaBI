import React from "react";
import { act, renderHook } from "@testing-library/react-native";
import {
  TabBarAccessoryContent,
  TabBarProvider,
  useTabBarAccessory,
  useTabBarControls,
  useTabBarState,
} from "../TabBarContext";

// Un écran monté est ici un écran qui a le focus.
jest.mock("@react-navigation/native", () => ({
  useFocusEffect: (effect: () => void) =>
    jest.requireActual("react").useEffect(effect, [effect]),
}));

// Le mock officiel recrée la valeur partagée à chaque rendu.
jest.mock("react-native-reanimated", () => ({
  useSharedValue: (value: number) =>
    jest.requireActual("react").useRef({ value }).current,
  withTiming: (value: number) => value,
}));

const segments = (key: string): TabBarAccessoryContent => ({
  kind: "segments",
  segments: [{ key, label: key, selected: true, onPress: jest.fn() }],
});

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <TabBarProvider>{children}</TabBarProvider>
);

const renderTabBar = () =>
  renderHook(() => ({ ...useTabBarState(), ...useTabBarControls() }), {
    wrapper,
  });

describe("TabBarContext", () => {
  test("starts visible, without accessory", () => {
    const { result } = renderTabBar();

    expect(result.current.isVisible).toBe(true);
    expect(result.current.accessory).toBeNull();
  });

  test("hides and shows the bar", () => {
    const { result } = renderTabBar();

    act(() => result.current.hideTabBar());
    expect(result.current.isVisible).toBe(false);
    expect(result.current.animatedPosition.value).toBe(150);

    act(() => result.current.showTabBar());
    expect(result.current.isVisible).toBe(true);
    expect(result.current.animatedPosition.value).toBe(0);
  });

  test("only lets the current owner remove the accessory", () => {
    const { result } = renderTabBar();
    const charts = segments("charts");

    act(() => {
      result.current.setAccessory("details", segments("details"));
      result.current.setAccessory("charts", charts);
      result.current.clearAccessory("details");
    });
    expect(result.current.accessory?.content).toBe(charts);

    act(() => result.current.clearAccessory("charts"));
    expect(result.current.accessory).toBeNull();
  });

  test("throws outside the provider", () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);

    expect(() => renderHook(() => useTabBarState())).toThrow(
      "useTabBarState must be used within a TabBarProvider"
    );
    expect(() => renderHook(() => useTabBarControls())).toThrow(
      "useTabBarControls must be used within a TabBarProvider"
    );

    jest.restoreAllMocks();
  });
});

describe("useTabBarAccessory", () => {
  const renderScreen = (initial: TabBarAccessoryContent | null) =>
    renderHook(
      ({ content }: { content: TabBarAccessoryContent | null }) => {
        useTabBarAccessory(content);
        return useTabBarState().accessory;
      },
      { wrapper, initialProps: { content: initial } }
    );

  test("shows, updates and removes the accessory of the screen", () => {
    const first = segments("a");
    const second = segments("b");
    const { result, rerender } = renderScreen(first);
    const owner = result.current?.owner;
    expect(result.current?.content).toBe(first);

    rerender({ content: second });
    expect(result.current).toEqual({ owner, content: second });

    rerender({ content: null });
    expect(result.current).toBeNull();
  });

  test("removes the accessory when the screen goes away", () => {
    const content = segments("a");
    const Screen = () => {
      useTabBarAccessory(content);
      return null;
    };
    const { result, rerender } = renderHook(() => useTabBarState().accessory, {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <TabBarProvider>
          {showScreen && <Screen />}
          {children}
        </TabBarProvider>
      ),
    });
    expect(result.current?.content).toBe(content);

    showScreen = false;
    rerender({});
    expect(result.current).toBeNull();
  });
});

let showScreen = true;
