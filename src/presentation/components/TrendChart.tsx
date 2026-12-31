import React, { useId, useState } from "react";
import { View } from "react-native";
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from "react-native-svg";
import { colors } from "../../design-system/tokens";
import { useLanguage } from "../i18n";
import { isOutOfRange } from "../hooks/useReferenceRanges";
import type { MarkerPoint } from "../hooks/useMarkerCharts";

interface Props {
  /** Du plus ancien au plus récent. */
  points: MarkerPoint[];
  refMin?: number;
  refMax?: number;
  height: number;
  /** Dates en bas ; `full` ajoute la grille et l'échelle. */
  axes?: "none" | "dates" | "full";
  isSmooth?: boolean;
  /** L'échelle part de zéro. */
  isFromZero?: boolean;
}

interface Position {
  x: number;
  y: number;
}

const SMOOTHING = 0.2;
const format = ({ x, y }: Position) => `${x.toFixed(1)} ${y.toFixed(1)}`;

const pathOf = (positions: Position[], isSmooth: boolean): string =>
  positions
    .map((p, i) => {
      if (i === 0) return `M ${format(p)}`;
      if (!isSmooth) return `L ${format(p)}`;
      const from = positions[i - 1];
      const before = positions[i - 2] ?? from;
      const after = positions[i + 1] ?? p;
      const c1 = {
        x: from.x + (p.x - before.x) * SMOOTHING,
        y: from.y + (p.y - before.y) * SMOOTHING,
      };
      const c2 = {
        x: p.x - (after.x - from.x) * SMOOTHING,
        y: p.y - (after.y - from.y) * SMOOTHING,
      };
      return `C ${format(c1)} ${format(c2)} ${format(p)}`;
    })
    .join(" ");

/** La courbe de toute l'app : accueil, épinglés et onglet Graphiques. */
export function TrendChart({
  points,
  refMin,
  refMax,
  height,
  axes = "none",
  isSmooth = false,
  isFromZero = false,
}: Props) {
  const { t } = useLanguage();
  const [width, setWidth] = useState(0);
  const gradientId = `band-${useId().replace(/\W/g, "")}`;

  const isDrawable = width > 0 && points.length > 0;
  const hasDates = axes !== "none";
  const hasScale = axes === "full";
  const pad = {
    left: hasScale ? 30 : 6,
    right: hasScale ? 12 : 6,
    top: hasDates ? 10 : 6,
    bottom: hasDates ? 22 : 6,
  };

  const values = points.map(({ v }) => v);
  const low = Math.min(...values, refMin ?? Infinity);
  const high = Math.max(...values, refMax ?? -Infinity);
  const margin = (high - low || Math.abs(high) || 1) * 0.1;
  const bottomValue = isFromZero ? 0 : low - margin;
  const topValue = high + margin;

  const isSameDay = points.every((p) => p.t === points[0].t);
  const times = points.map(({ t: time }, i) => (isSameDay ? i : time));
  const firstTime = times[0];
  const duration = times[times.length - 1] - firstTime;

  const innerWidth = width - pad.left - pad.right;
  const innerHeight = height - pad.top - pad.bottom;
  const xOf = (time: number) =>
    pad.left +
    (duration === 0 ? 0.5 : (time - firstTime) / duration) * innerWidth;
  const yOf = (value: number) =>
    height -
    pad.bottom -
    ((value - bottomValue) / (topValue - bottomValue)) * innerHeight;

  const positions = points.map(({ v }, i) => ({ x: xOf(times[i]), y: yOf(v) }));
  const last = points.length - 1;
  const labelled = [...new Set([0, Math.floor(last / 2), last])];
  const anchorOf = (i: number) => {
    if (last === 0) return "middle";
    if (i === 0) return "start";
    return i === last ? "end" : "middle";
  };

  return (
    <View
      style={{ height }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {isDrawable && (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#00C800" stopOpacity={0.22} />
              <Stop offset="1" stopColor="#00C800" stopOpacity={0.05} />
            </LinearGradient>
          </Defs>
          {hasScale &&
            [0, 1 / 3, 2 / 3, 1].map((part) => (
              <Line
                key={part}
                x1={pad.left}
                x2={width - pad.right}
                y1={pad.top + part * innerHeight}
                y2={pad.top + part * innerHeight}
                stroke={colors.chartGrid}
              />
            ))}
          {refMin !== undefined && refMax !== undefined && refMin < refMax && (
            <Rect
              x={pad.left}
              y={yOf(refMax)}
              width={innerWidth}
              height={yOf(refMin) - yOf(refMax)}
              fill={`url(#${gradientId})`}
            />
          )}
          <Path
            d={pathOf(positions, isSmooth)}
            fill="none"
            stroke={colors.chartLine}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {positions.map(({ x, y }, i) => (
            <Circle
              key={i}
              cx={x}
              cy={y}
              r={i === last ? 5 : 3.5}
              fill={
                isOutOfRange(points[i].v, { min: refMin, max: refMax })
                  ? colors.danger
                  : colors.primary
              }
              stroke="#fff"
              strokeWidth={1.5}
            />
          ))}
          {hasScale &&
            [topValue, bottomValue].map((value, i) => (
              <SvgText
                key={i}
                x={pad.left - 4}
                y={i === 0 ? pad.top + 4 : height - pad.bottom + 3}
                fontSize={9}
                fill={colors.chartAxisLabel}
                textAnchor="end"
              >
                {value.toLocaleString(t.locale, { maximumFractionDigits: 1 })}
              </SvgText>
            ))}
          {hasDates &&
            labelled.map((i) => (
              <SvgText
                key={i}
                x={positions[i].x}
                y={height - 6}
                fontSize={9}
                fill={colors.chartAxisLabel}
                textAnchor={anchorOf(i)}
              >
                {new Date(points[i].t).toLocaleDateString(t.locale, {
                  month: "numeric",
                  year: "2-digit",
                })}
              </SvgText>
            ))}
        </Svg>
      )}
    </View>
  );
}
