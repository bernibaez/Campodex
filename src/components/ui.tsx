import React, { useEffect } from "react";
import type { ReactNode } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ViewStyle,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { ArrowLeft, Award, ChevronRight, Compass, Moon, Search, Sun, X } from "lucide-react-native";
import Svg, { Circle } from "react-native-svg";
import { useAppState } from "../state/AppState";
import { ScalePressable } from "./Motion";

export function Button({
  children,
  onPress,
  variant = "primary",
  size = "md",
  fullWidth = false,
  disabled = false,
  style,
}: {
  children: ReactNode;
  onPress?: () => void;
  variant?: "primary" | "secondary" | "soft" | "accent" | "ghost" | "danger";
  size?: "sm" | "md";
  fullWidth?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const { theme } = useAppState();
  const bgMap = {
    primary: theme.primary,
    secondary: theme.surface,
    soft: theme.secondarySoft,
    accent: theme.accent,
    ghost: "transparent",
    danger: theme.danger,
  };
  const textMap = {
    primary: theme.primaryInk,
    secondary: theme.ink,
    soft: theme.secondary,
    accent: theme.accentInk,
    ghost: theme.secondary,
    danger: "#FFFFFF",
  };
  const borderColor = variant === "secondary" ? theme.line : "transparent";

  return (
    <ScalePressable
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.btn,
        {
          backgroundColor: bgMap[variant],
          borderColor,
          borderWidth: variant === "secondary" ? 1 : 0,
          minHeight: size === "sm" ? 42 : 52,
          paddingHorizontal: size === "sm" ? 16 : 22,
          borderRadius: 999,
          width: fullWidth ? "100%" : undefined,
          opacity: disabled ? 0.45 : 1,
        },
        style,
      ]}
    >
      {typeof children === "string" ? (
        <Text style={[styles.btnText, { color: textMap[variant], fontSize: size === "sm" ? 13 : 14 }]}>
          {children}
        </Text>
      ) : (
        <View style={styles.btnInner}>{children}</View>
      )}
    </ScalePressable>
  );
}

export function BrandMark() {
  const { theme } = useAppState();
  return (
    <View style={styles.brandRow}>
      <View
        style={[
          styles.brandIcon,
          { backgroundColor: theme.isDark ? "#182D37" : "#0F2933" },
        ]}
      >
        <Compass size={17} color="#EFC43B" strokeWidth={2.1} />
      </View>
      <View>
        <Text style={[styles.brandName, { color: theme.ink }]}>
          Campo<Text style={{ color: theme.accent }}>Dex</Text>
        </Text>
        <Text style={[styles.brandSub, { color: theme.muted }]}>CAMPOREES · RD</Text>
      </View>
    </View>
  );
}

export function PageHeader({
  title,
  subtitle,
  back = false,
  action,
  onBack,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  action?: ReactNode;
  onBack?: () => void;
}) {
  const { theme, goBack } = useAppState();
  return (
    <View style={styles.pageHeader}>
      <View style={styles.pageHeaderLeft}>
        {back && (
          <Pressable
            onPress={onBack || goBack}
            accessibilityLabel="Volver"
            style={styles.backBtn}
          >
            <ArrowLeft size={20} color={theme.ink} strokeWidth={2.1} />
          </Pressable>
        )}
        <View style={{ flex: 1 }}>
          <Text style={[styles.pageTitle, { color: theme.ink }]} numberOfLines={2}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.pageSub, { color: theme.muted }]}>{subtitle}</Text>
          ) : null}
        </View>
      </View>
      {action ? <View>{action}</View> : null}
    </View>
  );
}

export function SectionTitle({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  const { theme } = useAppState();
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: theme.ink }]}>{title}</Text>
      {action ? (
        <Pressable onPress={onAction} style={styles.sectionAction} disabled={!onAction}>
          <Text style={[styles.sectionActionText, { color: theme.secondary }]}>{action}</Text>
          {onAction ? <ChevronRight size={14} color={theme.secondary} /> : null}
        </Pressable>
      ) : null}
    </View>
  );
}

export function SearchInput({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
}) {
  const { theme } = useAppState();
  return (
    <View
      style={[
        styles.searchBox,
        { backgroundColor: theme.surface2, borderColor: theme.line },
      ]}
    >
      <Search size={16} color={theme.muted} strokeWidth={2} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.muted}
        style={[styles.searchInput, { color: theme.ink }]}
      />
      {value.length > 0 && (
        <Pressable onPress={() => onChangeText("")} style={styles.clearBtn}>
          <X size={15} color={theme.muted} />
        </Pressable>
      )}
    </View>
  );
}

export function Chip({
  active = false,
  onPress,
  label,
}: {
  active?: boolean;
  onPress?: () => void;
  label: string;
}) {
  const { theme } = useAppState();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: active ? theme.primary : theme.surface2,
          borderColor: active ? theme.primary : "transparent",
        },
      ]}
    >
      <Text
        style={[
          styles.chipText,
          { color: active ? theme.primaryInk : theme.ink },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function ProgressBar({
  value,
  label,
  showPercent = true,
  tint,
  trackColor,
  labelColor,
  percentColor,
}: {
  value: number;
  label?: string;
  showPercent?: boolean;
  tint?: string;
  trackColor?: string;
  labelColor?: string;
  percentColor?: string;
}) {
  const { theme } = useAppState();
  const safe = Math.max(0, Math.min(100, Math.round(value)));
  const progress = useSharedValue(safe);

  useEffect(() => {
    progress.value = withTiming(safe, {
      duration: 360,
      easing: Easing.out(Easing.cubic),
    });
  }, [safe, progress]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${progress.value}%`,
  }));

  return (
    <View style={{ width: "100%" }}>
      {(label || showPercent) && (
        <View style={styles.progressHeader}>
          {label ? (
            <Text style={[styles.progressLabel, { color: labelColor || theme.muted }]}>
              {label}
            </Text>
          ) : (
            <View />
          )}
          {showPercent ? (
            <Text style={[styles.progressPct, { color: percentColor || theme.ink }]}>
              {safe}%
            </Text>
          ) : null}
        </View>
      )}
      <View style={[styles.progressTrack, { backgroundColor: trackColor || theme.surface2 }]}>
        <Animated.View
          style={[
            styles.progressFill,
            { backgroundColor: tint || theme.secondary },
            barStyle,
          ]}
        />
      </View>
    </View>
  );
}

export function ProgressRing({
  value,
  max,
  size = 64,
  strokeWidth = 5.5,
  label,
  sublabel,
  tint,
}: {
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  tint?: string;
}) {
  const { theme } = useAppState();
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value / Math.max(1, max)));
  const strokeDashoffset = circumference * (1 - pct);

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: "-90deg" }] }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={theme.line}
          strokeWidth={strokeWidth}
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={tint || theme.secondary}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
        />
      </Svg>
      <View style={styles.ringCenter}>
        <Text style={[styles.ringLabel, { color: theme.ink }]}>{label ?? `${value}/${max}`}</Text>
        {sublabel ? (
          <Text style={[styles.ringSub, { color: theme.muted }]}>{sublabel}</Text>
        ) : null}
      </View>
    </View>
  );
}

export function ListRow({
  icon,
  title,
  detail,
  badge,
  onPress,
  danger = false,
  grouped = false,
}: {
  icon?: ReactNode;
  title: string;
  detail?: string;
  badge?: string;
  onPress?: () => void;
  danger?: boolean;
  grouped?: boolean;
}) {
  const { theme } = useAppState();
  return (
    <ScalePressable
      onPress={onPress}
      scaleTo={0.99}
      style={[
        grouped ? styles.listRowGrouped : styles.listRow,
        !grouped && {
          backgroundColor: danger ? theme.dangerSoft : theme.surface,
          borderColor: danger ? `${theme.danger}30` : theme.line,
        },
      ]}
    >
      {icon ? (
        <View
          style={[
            styles.rowIcon,
            { backgroundColor: danger ? `${theme.danger}18` : theme.bg },
          ]}
        >
          {icon}
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text
          style={[styles.rowTitle, { color: danger ? theme.danger : theme.ink }]}
          numberOfLines={1}
        >
          {title}
        </Text>
        {detail ? (
          <Text style={[styles.rowDetail, { color: theme.muted }]} numberOfLines={1}>
            {detail}
          </Text>
        ) : null}
      </View>
      {badge ? (
        <View style={[styles.rowBadge, { backgroundColor: theme.accentSoft }]}>
          <Text style={[styles.rowBadgeText, { color: theme.isDark ? theme.accent : theme.ink }]}>
            {badge}
          </Text>
        </View>
      ) : null}
      <ChevronRight size={16} color={theme.muted} strokeWidth={1.8} />
    </ScalePressable>
  );
}

export function ThemeToggleButton() {
  const { dark, toggleDark, theme } = useAppState();
  return (
    <Pressable
      onPress={toggleDark}
      accessibilityLabel="Cambiar tema"
      style={[
        styles.iconBtn,
        { backgroundColor: theme.surface, borderColor: theme.line },
      ]}
    >
      {dark ? (
        <Sun size={18} color={theme.accent} strokeWidth={2} />
      ) : (
        <Moon size={18} color={theme.ink} strokeWidth={2} />
      )}
    </Pressable>
  );
}

export function AchievementUnlockModal() {
  const { unlockedBadgeToast, dismissUnlockedBadge, theme } = useAppState();
  return (
    <Modal
      visible={Boolean(unlockedBadgeToast)}
      transparent
      animationType="none"
      onRequestClose={dismissUnlockedBadge}
    >
      <Animated.View entering={FadeIn.duration(180)} style={styles.unlockOverlay}>
        <Animated.View
          entering={FadeIn.duration(200).easing(Easing.out(Easing.cubic))}
          style={[
            styles.unlockCard,
            { backgroundColor: theme.surface, borderColor: theme.line },
          ]}
        >
          <View style={[styles.unlockIcon, { backgroundColor: theme.accentSoft }]}>
            <Award size={28} color={theme.accent} strokeWidth={2.1} />
          </View>
          <Text style={[styles.unlockEyebrow, { color: theme.amber }]}>LOGRO DESBLOQUEADO</Text>
          <Text style={[styles.unlockTitle, { color: theme.ink }]}>
            {unlockedBadgeToast?.name}
          </Text>
          <Text style={[styles.unlockDesc, { color: theme.muted }]}>
            {unlockedBadgeToast?.description}
          </Text>
          <Button fullWidth onPress={dismissUnlockedBadge} style={{ marginTop: 18 }}>
            Continuar
          </Button>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  btnInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  btnText: {
    fontWeight: "700",
    letterSpacing: -0.15,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  brandIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  brandName: {
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: -0.45,
  },
  brandSub: {
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 1.7,
    marginTop: 0.5,
  },
  pageHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  pageHeaderLeft: {
    flexDirection: "row",
    alignItems: "flex-start",
    flex: 1,
    gap: 6,
  },
  backBtn: {
    width: 38,
    height: 38,
    marginLeft: -8,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  pageTitle: {
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: -0.7,
    lineHeight: 31,
  },
  pageSub: {
    fontSize: 13.5,
    marginTop: 3,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: 16.5,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  sectionAction: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 32,
    gap: 2,
  },
  sectionActionText: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 48,
    borderRadius: 999,
    borderWidth: 0,
    paddingHorizontal: 16,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    paddingVertical: 9,
  },
  clearBtn: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  chip: {
    minHeight: 38,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: "600",
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: "500",
  },
  progressPct: {
    fontSize: 12,
    fontWeight: "600",
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
  },
  ringCenter: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  ringLabel: {
    fontSize: 13.5,
    fontWeight: "700",
  },
  ringSub: {
    fontSize: 8.5,
    fontWeight: "600",
    letterSpacing: 0.7,
  },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    minHeight: 60,
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  listRowGrouped: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    minHeight: 56,
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  rowIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: "600",
  },
  rowDetail: {
    fontSize: 12,
    marginTop: 1.5,
  },
  rowBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  rowBadgeText: {
    fontSize: 10.5,
    fontWeight: "700",
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  unlockOverlay: {
    flex: 1,
    backgroundColor: "rgba(16,44,54,0.48)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  unlockCard: {
    width: "100%",
    maxWidth: 330,
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
  },
  unlockIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  unlockEyebrow: {
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 1.3,
  },
  unlockTitle: {
    fontSize: 19,
    fontWeight: "700",
    marginTop: 4,
    textAlign: "center",
  },
  unlockDesc: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
    marginTop: 6,
  },
});
