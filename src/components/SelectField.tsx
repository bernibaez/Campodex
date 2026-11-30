import React, { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { Check, ChevronDown } from "lucide-react-native";
import { useAppState } from "../state/AppState";
import { BottomSheet } from "./BottomSheet";
import { SearchInput } from "./ui";

export interface SelectOption {
  value: string;
  label: string;
  detail?: string;
}

const normalize = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Campo desplegable con búsqueda que abre una hoja inferior. */
export function SelectField({
  label,
  placeholder,
  value,
  options,
  onChange,
  loading = false,
  disabled = false,
  emptyText = "No hay opciones disponibles.",
  searchable,
  footer,
}: {
  label: string;
  placeholder: string;
  value: string | null;
  options: SelectOption[];
  onChange: (value: string) => void;
  loading?: boolean;
  disabled?: boolean;
  emptyText?: string;
  searchable?: boolean;
  /** Contenido extra al final de la lista (p. ej. «Agregar mi club»). */
  footer?: (close: () => void) => ReactNode;
}) {
  const { theme } = useAppState();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selected = options.find((o) => o.value === value);
  const showSearch = searchable ?? options.length > 8;

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return options;
    return options.filter((o) => normalize(`${o.label} ${o.detail ?? ""}`).includes(q));
  }, [options, query]);

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  return (
    <View>
      <Text style={[styles.label, { color: theme.ink }]}>{label}</Text>
      <Pressable
        disabled={disabled}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? placeholder}`}
        style={[
          styles.field,
          {
            backgroundColor: theme.surface,
            borderColor: selected ? theme.secondary : theme.line,
            opacity: disabled ? 0.5 : 1,
          },
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text
            numberOfLines={1}
            style={{ fontSize: 14, fontWeight: selected ? "600" : "400", color: selected ? theme.ink : theme.muted }}
          >
            {selected?.label ?? placeholder}
          </Text>
          {selected?.detail ? (
            <Text numberOfLines={1} style={{ fontSize: 12, color: theme.muted, marginTop: 1 }}>
              {selected.detail}
            </Text>
          ) : null}
        </View>
        {loading ? (
          <ActivityIndicator size="small" color={theme.secondary} />
        ) : (
          <ChevronDown size={18} color={theme.muted} />
        )}
      </Pressable>

      <BottomSheet open={open} onClose={close} title={label}>
        {showSearch && (
          <View style={{ marginBottom: 10 }}>
            <SearchInput value={query} onChangeText={setQuery} placeholder="Buscar…" />
          </View>
        )}
        {loading ? (
          <ActivityIndicator style={{ marginVertical: 24 }} color={theme.secondary} />
        ) : filtered.length === 0 ? (
          <Text style={{ color: theme.muted, fontSize: 13, paddingVertical: 14 }}>
            {query ? "Sin resultados para tu búsqueda." : emptyText}
          </Text>
        ) : (
          <View style={{ gap: 8 }}>
            {filtered.map((o) => {
              const active = o.value === value;
              return (
                <Pressable
                  key={o.value}
                  onPress={() => {
                    onChange(o.value);
                    close();
                  }}
                  style={[
                    styles.option,
                    {
                      backgroundColor: active ? theme.secondarySoft : theme.surface,
                      borderColor: active ? theme.secondary : theme.line,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: "600", color: theme.ink }}>{o.label}</Text>
                    {o.detail ? (
                      <Text style={{ fontSize: 12, color: theme.muted, marginTop: 1 }}>{o.detail}</Text>
                    ) : null}
                  </View>
                  {active && <Check size={16} color={theme.secondary} />}
                </Pressable>
              );
            })}
          </View>
        )}
        {footer ? <View style={{ marginTop: 14 }}>{footer(close)}</View> : null}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 12, fontWeight: "600", marginBottom: 6 },
  field: {
    minHeight: 50,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  option: {
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
});
