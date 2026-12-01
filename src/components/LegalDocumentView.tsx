import React, { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useAppState } from "../state/AppState";
import { catalogService } from "../services/catalogService";
import { isSupabaseConfigured } from "../services/supabase";
import type { LegalDocument } from "../types";
import bundledLegal from "../data/legalDocuments.json";

/** Copia incluida en la app (la genera supabase/build_seed.py desde supabase/legal/*.md). */
const BUNDLED = bundledLegal as Omit<LegalDocument, "updated_at">[];

/**
 * Muestra un documento legal. Usa la versión publicada en la base de datos y,
 * si no hay base de datos o conexión, la copia que viene dentro de la app.
 */
export function LegalDocumentView({ slug }: { slug: "terminos" | "privacidad" }) {
  const { theme } = useAppState();
  const fallback = BUNDLED.find((d) => d.slug === slug) ?? null;
  const [doc, setDoc] = useState<Pick<LegalDocument, "content" | "version"> | null>(
    isSupabaseConfigured ? null : fallback,
  );

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    catalogService
      .legalDocument(slug)
      .then((d) => active && setDoc(d ?? fallback))
      .catch(() => active && setDoc(fallback));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  if (!doc) return <ActivityIndicator style={{ marginVertical: 30 }} color={theme.secondary} />;

  return (
    <View style={{ gap: 8 }}>
      {doc.content.split("\n").map((raw, i) => {
        const line = raw.trim();
        if (!line) return null;
        if (line.startsWith("## ")) {
          return (
            <Text key={i} style={{ fontSize: 15.5, fontWeight: "700", color: theme.ink, marginTop: 10 }}>
              {line.slice(3)}
            </Text>
          );
        }
        if (line.startsWith("- ")) {
          return (
            <View key={i} style={{ flexDirection: "row", gap: 8, paddingRight: 6 }}>
              <Text style={{ color: theme.secondary, fontSize: 14, lineHeight: 21 }}>•</Text>
              <Text style={{ flex: 1, color: theme.ink, fontSize: 14, lineHeight: 21 }}>{line.slice(2)}</Text>
            </View>
          );
        }
        if (i === 0) {
          return (
            <Text key={i} style={{ color: theme.muted, fontSize: 12, fontWeight: "600" }}>
              {line}
            </Text>
          );
        }
        return (
          <Text key={i} style={{ color: theme.ink, fontSize: 14, lineHeight: 21 }}>
            {line}
          </Text>
        );
      })}
    </View>
  );
}
