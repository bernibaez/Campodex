import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import { PageHeader } from "../components/ui";
import { LegalDocumentView } from "../components/LegalDocumentView";

/** Términos y Condiciones o Política de Privacidad, cargados desde la base de datos. */
export function LegalScreen({ slug }: { slug: "terminos" | "privacidad" }) {
  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title={slug === "terminos" ? "Términos y Condiciones" : "Política de Privacidad"}
        back
      />
      <LegalDocumentView slug={slug} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 12, paddingBottom: 40 },
});
