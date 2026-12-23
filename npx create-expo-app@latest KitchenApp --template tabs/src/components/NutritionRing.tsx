import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { MacroNutrition } from '../types/types';

interface NutritionRingProps {
  nutrition: MacroNutrition;
  subtitle?: string;
}

export function NutritionRing({
  nutrition,
  subtitle = '1 Porsiyon',
}: NutritionRingProps) {
  const size = 112;
  const strokeWidth = 11;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const proteinCal = Math.max(0, nutrition.protein * 4);
  const carbsCal = Math.max(0, nutrition.carbs * 4);
  const fatCal = Math.max(0, nutrition.fat * 9);
  const totalMacroCal = Math.max(1, proteinCal + carbsCal + fatCal);

  const proteinFraction = proteinCal / totalMacroCal;
  const carbsFraction = carbsCal / totalMacroCal;
  const fatFraction = fatCal / totalMacroCal;

  const proteinLen = circumference * proteinFraction;
  const carbsLen = circumference * carbsFraction;
  const fatLen = circumference * fatFraction;

  const carbsOffset = -proteinLen;
  const fatOffset = -(proteinLen + carbsLen);

  return (
    <View style={styles.container}>
      <View style={styles.ringWrapper}>
        <Svg width={size} height={size}>
          <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={COLORS.surfaceAlt}
              strokeWidth={strokeWidth}
              fill="transparent"
            />
            {proteinLen > 0 && (
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={COLORS.macro.protein}
                strokeWidth={strokeWidth}
                strokeDasharray={`${proteinLen} ${circumference}`}
                strokeDashoffset={0}
                strokeLinecap="butt"
                fill="transparent"
              />
            )}
            {carbsLen > 0 && (
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={COLORS.macro.carbs}
                strokeWidth={strokeWidth}
                strokeDasharray={`${carbsLen} ${circumference}`}
                strokeDashoffset={carbsOffset}
                strokeLinecap="butt"
                fill="transparent"
              />
            )}
            {fatLen > 0 && (
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={COLORS.macro.fat}
                strokeWidth={strokeWidth}
                strokeDasharray={`${fatLen} ${circumference}`}
                strokeDashoffset={fatOffset}
                strokeLinecap="butt"
                fill="transparent"
              />
            )}
          </G>
        </Svg>
        <View style={styles.centerTextBox}>
          <Text style={styles.calValue}>{Math.round(nutrition.calories)}</Text>
          <Text style={styles.calUnit}>kcal</Text>
          <Text style={styles.subLabel}>{subtitle}</Text>
        </View>
      </View>

      <View style={styles.legendCol}>
        <View style={styles.legendCard}>
          <View
            style={[styles.dot, { backgroundColor: COLORS.macro.protein }]}
          />
          <Text style={styles.legendName}>Protein</Text>
          <Text style={styles.legendVal}>{nutrition.protein} g</Text>
        </View>

        <View style={styles.legendCard}>
          <View style={[styles.dot, { backgroundColor: COLORS.macro.carbs }]} />
          <Text style={styles.legendName}>Karbonhidrat</Text>
          <Text style={styles.legendVal}>{nutrition.carbs} g</Text>
        </View>

        <View style={styles.legendCard}>
          <View style={[styles.dot, { backgroundColor: COLORS.macro.fat }]} />
          <Text style={styles.legendName}>Yağ</Text>
          <Text style={styles.legendVal}>{nutrition.fat} g</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.lg,
  },
  ringWrapper: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerTextBox: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calValue: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.accent,
    lineHeight: 22,
  },
  calUnit: {
    ...TYPOGRAPHY.small,
    color: COLORS.primaryDark,
  },
  subLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
    fontWeight: '600',
    marginTop: 1,
  },
  legendCol: {
    flex: 1,
    gap: SPACING.xs + 2,
  },
  legendCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    gap: SPACING.sm,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: RADIUS.full,
  },
  legendName: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    flex: 1,
  },
  legendVal: {
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.accent,
  },
});
