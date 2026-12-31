import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Pressable,
  StyleSheet,
  TextInput,
  type TextInputInstance,
  View,
} from "react-native";
import { Stack, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  Banner,
  colors,
  elevation,
  radii,
  ScreenHeader,
  spacing,
} from "../../../design-system";
import { EmptyState } from "../../components/EmptyState";
import { MarkerList } from "../../components/MarkerList";
import {
  buildCategories,
  matchesMarker,
  useMarkerCharts,
} from "../../hooks/useMarkerCharts";
import { useLanguage } from "../../i18n";
import { hasSystemTabBar } from "../../navigation/tabs";

interface SearchFieldProps {
  query: string;
  onChange: (query: string) => void;
}

/** Notre champ, là où iOS 26 ne fournit pas le sien. */
function SearchField({ query, onChange }: SearchFieldProps) {
  const { t } = useLanguage();
  const input = useRef<TextInputInstance>(null);

  useFocusEffect(
    useCallback(() => {
      // Android n'ouvre pas le clavier pendant le changement d'onglet.
      const timer = setTimeout(() => input.current?.focus(), 150);
      return () => clearTimeout(timer);
    }, [])
  );

  return (
    <View style={styles.field}>
      <Ionicons name="search-outline" size={18} color={colors.textBody} />
      <TextInput
        ref={input}
        value={query}
        onChangeText={onChange}
        placeholder={t.search.placeholder}
        placeholderTextColor={colors.textBody}
        returnKeyType="search"
        autoCorrect={false}
        style={styles.input}
      />
      {query !== "" && (
        <Pressable
          onPress={() => onChange("")}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={t.search.clear}
        >
          <Ionicons name="close-circle" size={18} color={colors.textBody} />
        </Pressable>
      )}
    </View>
  );
}

export function SearchScreen() {
  const { t } = useLanguage();
  const { data, pinned, togglePin, error } = useMarkerCharts();
  const [query, setQuery] = useState("");
  const isSearching = query.trim() !== "";
  const categories = useMemo(
    () =>
      data && isSearching
        ? buildCategories(data, "Tout", (key) => matchesMarker(key, query, t))
        : [],
    [data, isSearching, query, t]
  );

  return (
    <>
      {hasSystemTabBar && (
        <Stack.Screen
          options={{
            title: t.tabs.search,
            headerSearchBarOptions: {
              placeholder: t.search.placeholder,
              onChangeText: (event) => setQuery(event.nativeEvent.text),
              onCancelButtonPress: () => setQuery(""),
            },
          }}
        />
      )}
      <MarkerList
        categories={categories}
        pinned={pinned}
        onTogglePin={togglePin}
        isUnderHeader={hasSystemTabBar}
        header={
          <View>
            {!hasSystemTabBar && (
              <>
                <ScreenHeader title={t.tabs.search} />
                <SearchField query={query} onChange={setQuery} />
              </>
            )}
            {error && (
              <View style={styles.error}>
                <Banner kind="error">{error}</Banner>
              </View>
            )}
          </View>
        }
        empty={
          isSearching && data ? (
            <EmptyState
              title={t.search.noResults}
              hint={t.search.noResultsHint}
            />
          ) : (
            <EmptyState title={t.search.hintTitle} hint={t.search.hint} />
          )
        }
      />
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginHorizontal: spacing[4],
    paddingHorizontal: spacing[3],
    minHeight: 48,
    backgroundColor: colors.bgElevated,
    borderRadius: radii.lg,
    ...elevation[1],
  },
  input: { flex: 1, fontSize: 16, color: colors.text, padding: 0 },
  error: { paddingHorizontal: spacing[4], paddingTop: spacing[3] },
});
