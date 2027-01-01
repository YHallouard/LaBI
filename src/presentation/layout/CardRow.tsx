import React from "react";
import { StyleSheet, View } from "react-native";
import { spacing } from "../../design-system/tokens";

export const toRows = <T,>(items: T[], columns: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / columns) }, (_, row) =>
    items.slice(row * columns, (row + 1) * columns)
  );

interface Props {
  columns: number;
  children: React.ReactNode[];
}

/** Une rangée de cartes ; la dernière garde la largeur des autres. */
export function CardRow({ columns, children }: Props) {
  return (
    <View style={styles.row}>
      {children.map((child, i) => (
        <View key={i} style={styles.cell}>
          {child}
        </View>
      ))}
      {children.length < columns && <View style={styles.cell} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: spacing[3] },
  cell: { flex: 1, minWidth: 0 },
});
