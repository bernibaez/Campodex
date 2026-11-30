import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Award, CheckCircle2, Eye, FileBadge, Share2, ShieldCheck } from "lucide-react-native";
import { useAppState } from "../state/AppState";
import type { CertificateItem } from "../types";
import { shareDemoCertificate } from "../utils/helpers";
import { BottomSheet } from "../components/BottomSheet";
import { Button, PageHeader } from "../components/ui";

export function CertificatesScreen() {
  const { theme, certificates, user, notify } = useAppState();
  const [preview, setPreview] = useState<CertificateItem | null>(null);

  const exportCert = async (cert: CertificateItem) => {
    await shareDemoCertificate({ ...cert, recipient: user.fullName });
    notify(`Certificado compartido (${cert.verificationId})`);
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Certificados"
        subtitle="Participación y especialidades"
        back
      />

      <View
        style={[
          styles.infoBox,
          { backgroundColor: theme.surface, borderColor: theme.line },
        ]}
      >
        <ShieldCheck size={15} color={theme.secondary} />
        <Text style={{ flex: 1, fontSize: 12, color: theme.muted }}>
          Identificadores demostrativos listos para validación institucional.
        </Text>
      </View>

      {certificates.map((cert) => {
        const ready = cert.status === "Disponible";
        return (
          <View
            key={cert.id}
            style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}
          >
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: ready ? "#102C36" : theme.surface2 },
                ]}
              >
                {cert.type === "Participación" ? (
                  <FileBadge size={19} color={ready ? "#EFC43B" : theme.muted} />
                ) : (
                  <Award size={19} color={ready ? "#EFC43B" : theme.muted} />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 10, fontWeight: "700", color: theme.secondary }}>
                  {cert.type.toUpperCase()} · {cert.status.toUpperCase()}
                </Text>
                <Text style={{ fontSize: 14.5, fontWeight: "700", color: theme.ink, marginTop: 2 }}>
                  {cert.title}
                </Text>
                <Text style={{ fontSize: 12, color: theme.muted, marginTop: 2 }}>
                  {cert.issuer} · {cert.issuedDate}
                </Text>
                <Text style={{ fontSize: 10.5, color: theme.muted, marginTop: 2 }}>
                  ID: {cert.verificationId}
                </Text>
              </View>
            </View>
            {ready && (
              <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
                <Button size="sm" variant="secondary" style={{ flex: 1 }} onPress={() => setPreview(cert)}>
                  <Eye size={14} color={theme.ink} />
                  <Text style={{ color: theme.ink, fontWeight: "600", fontSize: 12.5 }}>Vista previa</Text>
                </Button>
                <Button size="sm" style={{ flex: 1 }} onPress={() => exportCert(cert)}>
                  <Share2 size={14} color={theme.primaryInk} />
                  <Text style={{ color: theme.primaryInk, fontWeight: "600", fontSize: 12.5 }}>
                    Compartir
                  </Text>
                </Button>
              </View>
            )}
          </View>
        );
      })}

      <BottomSheet
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title="Vista previa del certificado"
        subtitle={preview?.verificationId}
      >
        {preview && (
          <View style={{ gap: 14 }}>
            <View style={styles.certSheet}>
              <Text style={{ fontSize: 10, fontWeight: "700", color: "#173D32", letterSpacing: 1.4 }}>
                CAMPOREE CONNECT · {preview.camporee}
              </Text>
              <Text style={{ fontSize: 19, fontWeight: "700", color: "#102C36", marginTop: 6 }}>
                Certificado de {preview.type}
              </Text>
              <Text style={{ fontSize: 12, color: "#5F7177", marginTop: 10 }}>Otorgado a</Text>
              <Text style={{ fontSize: 20, fontWeight: "700", color: "#102C36", marginTop: 2 }}>
                {user.fullName}
              </Text>
              <Text style={{ fontSize: 12, color: "#5F7177", textAlign: "center", marginTop: 6 }}>
                Por completar {preview.title} ({preview.issuer}).
              </Text>
              <View style={styles.verBadge}>
                <CheckCircle2 size={13} color="#102C36" />
                <Text style={{ fontSize: 11, fontWeight: "700", color: "#102C36" }}>
                  {preview.verificationId}
                </Text>
              </View>
            </View>
            <Button fullWidth onPress={() => exportCert(preview)}>
              Exportar / Compartir certificado
            </Button>
          </View>
        )}
      </BottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 32 },
  infoBox: { flexDirection: "row", gap: 8, padding: 12, borderRadius: 12, borderWidth: 1 },
  card: { borderRadius: 14, borderWidth: 1, padding: 14 },
  iconBox: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  certSheet: {
    borderWidth: 1.5,
    borderColor: "#102C36",
    backgroundColor: "#F7F8F5",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
  },
  verBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FBF3D5",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginTop: 14,
  },
});
