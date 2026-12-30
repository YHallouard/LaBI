import React, {
  createContext,
  useCallback,
  useContext,
  useId,
  useMemo,
  useState,
} from "react";
import { useFocusEffect } from "@react-navigation/native";
import type { Ionicons } from "@expo/vector-icons";
import {
  useSharedValue,
  withTiming,
  WithTimingConfig,
  SharedValue,
} from "react-native-reanimated";

export interface TabBarAction {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  role?: "default" | "primary" | "destructive";
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}

export interface TabBarSegment {
  key: string;
  label: string;
  accessibilityLabel?: string;
  selected: boolean;
  onPress: () => void;
}

/**
 * Ce qu'un écran demande à la barre d'afficher. Des données, jamais des
 * composants : la barre reste seule responsable de l'apparence.
 */
export type TabBarAccessoryContent =
  | { kind: "actions"; actions: TabBarAction[] }
  | { kind: "segments"; segments: TabBarSegment[] };

export interface OwnedAccessory {
  owner: string;
  content: TabBarAccessoryContent;
}

interface TabBarControls {
  setAccessory: (owner: string, content: TabBarAccessoryContent) => void;
  clearAccessory: (owner: string) => void;
  hideTabBar: () => void;
  showTabBar: () => void;
}

interface TabBarState {
  accessory: OwnedAccessory | null;
  isVisible: boolean;
  animatedPosition: SharedValue<number>;
}

// Deux contextes : un écran qui déclare son bandeau ne dépend que des
// commandes, et n'est donc pas redessiné quand le bandeau change.
const TabBarControlsContext = createContext<TabBarControls | undefined>(
  undefined
);
const TabBarStateContext = createContext<TabBarState | undefined>(undefined);

const ANIMATION: WithTimingConfig = { duration: 300 };

export const useTabBarControls = (): TabBarControls => {
  const controls = useContext(TabBarControlsContext);
  if (!controls) {
    throw new Error("useTabBarControls must be used within a TabBarProvider");
  }
  return controls;
};

export const useTabBarState = (): TabBarState => {
  const state = useContext(TabBarStateContext);
  if (!state) {
    throw new Error("useTabBarState must be used within a TabBarProvider");
  }
  return state;
};

/**
 * Affiche un bandeau au-dessus des onglets tant que l'écran a le focus.
 * `content` doit être mémoïsé ; `null` pour ne rien afficher.
 */
export const useTabBarAccessory = (
  content: TabBarAccessoryContent | null
): void => {
  const owner = useId();
  const { setAccessory, clearAccessory } = useTabBarControls();

  useFocusEffect(
    useCallback(() => {
      if (!content) return undefined;
      setAccessory(owner, content);
      return () => clearAccessory(owner);
    }, [owner, content, setAccessory, clearAccessory])
  );
};

interface TabBarProviderProps {
  children: React.ReactNode;
}

export const TabBarProvider: React.FC<TabBarProviderProps> = ({ children }) => {
  const [accessory, setAccessoryState] = useState<OwnedAccessory | null>(null);
  const [isVisible, setIsVisible] = useState<boolean>(true);
  const animatedPosition = useSharedValue(0);

  const setAccessory = useCallback(
    (owner: string, content: TabBarAccessoryContent): void => {
      setAccessoryState({ owner, content });
    },
    []
  );

  // Le nouvel écran peut se déclarer avant que l'ancien se retire : seul le
  // propriétaire actuel peut enlever le bandeau.
  const clearAccessory = useCallback((owner: string): void => {
    setAccessoryState((current) => (current?.owner === owner ? null : current));
  }, []);

  const hideTabBar = useCallback((): void => {
    setIsVisible(false);
    animatedPosition.value = withTiming(150, ANIMATION);
  }, [animatedPosition]);

  const showTabBar = useCallback((): void => {
    setIsVisible(true);
    animatedPosition.value = withTiming(0, ANIMATION);
  }, [animatedPosition]);

  const controls = useMemo(
    () => ({ setAccessory, clearAccessory, hideTabBar, showTabBar }),
    [setAccessory, clearAccessory, hideTabBar, showTabBar]
  );
  const state = useMemo(
    () => ({ accessory, isVisible, animatedPosition }),
    [accessory, isVisible, animatedPosition]
  );

  return (
    <TabBarControlsContext.Provider value={controls}>
      <TabBarStateContext.Provider value={state}>
        {children}
      </TabBarStateContext.Provider>
    </TabBarControlsContext.Provider>
  );
};
