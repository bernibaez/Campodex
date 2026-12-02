import React, { useEffect, useState } from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { Globe, Instagram, Mail, MessageCircle, Phone, ShieldCheck } from "lucide-react-native";
import { useAppState } from "../state/AppState";
import { Button } from "./ui";
import { catalogService, type AssociationContact } from "../services/catalogService";
import { isSupabaseConfigured } from "../services/supabase";
import type { DbAssociation } from "../types";

/**
 * "Mi club no aparece": los clubes solo los crea un organizador, así que aquí se
 * muestra a quién contactar y se permite seguir sin club (lo asignan después).
 */
export function ClubContactCard({
  association,
  onContinueWithoutClub,
  onBack,
}: {
  association: DbAssociation | null;
  onContinueWithoutClub: () => void;
  onBack: () => void;
}) {
  const { theme } = useAppState();
  const [contacts, setContacts] = useState<AssociationContact[] | null>(null);

  useEffect(() => {
    if (!association || !isSupabaseConfigured) {
      setContacts([]);
      return;
    }
    catalogService
      .contacts(association.id)
      .then(setContacts)
      .catch(() => setContacts([]));
  }, [association]);

  const open = (url: string) => Linking.openURL(url).catch(() => undefined);
  const Row = ({ icon, label, onPress }: { icon: React.ReactNode; label: string; onPress: () => void }) => (
    <Pressable onPress={onPress} style={[styles.row, { borderColor: theme.line }]} accessibilityRole="link">
      {icon}
      <Text style={{ flex: 1, color: theme.ink, fontSize: 13.5, fontWeight: "600" }} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
      <View style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}>
        <ShieldCheck size={20} color={theme.secondary} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontSize: 15, fontWeight: "800", color: theme.ink }}>Tu club todavía no está registrado</Text>
          <Text style={{ fontSize: 12.5, color: theme.muted, lineHeight: 18 }}>
            Para evitar clubes inventados, solo un organizador de tu asociación puede añadir clubes. Pídele a
            tu director que lo solicite, o escribe a:
          </Text>
        </View>
      </View>

      {contacts === null ? (
        <ActivityIndicator color={theme.secondary} />
      ) : (
        <View style={{ gap: 8 }}>
          {contacts.map((c) => (
            <View key={c.id} style={{ gap: 6 }}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: theme.muted }}>
                {c.name}
                {c.role_label ? ` · ${c.role_label}` : ""}
              </Text>
              {c.whatsapp ? (
                <Row
                  icon={<MessageCircle size={16} color={theme.secondary} />}
                  label={`WhatsApp ${c.whatsapp}`}
                  onPress={() => open(`https://wa.me/${c.whatsapp!.replace(/\D/g, "")}`)}
                />
              ) : null}
              {c.phone ? (
                <Row icon={<Phone size={16} color={theme.secondary} />} label={c.phone} onPress={() => open(`tel:${c.phone}`)} />
              ) : null}
              {c.email ? (
                <Row icon={<Mail size={16} color={theme.secondary} />} label={c.email} onPress={() => open(`mailto:${c.email}`)} />
              ) : null}
            </View>
          ))}
          {association?.instagram_url ? (
            <Row
              icon={<Instagram size={16} color={theme.secondary} />}
              label={`Ministerio Juvenil · ${association.instagram_url.replace(/^https?:\/\/(www\.)?instagram\.com\//, "@").replace(/\/$/, "")}`}
              onPress={() => open(association.instagram_url!)}
            />
          ) : null}
          {association?.website ? (
            <Row
              icon={<Globe size={16} color={theme.secondary} />}
              label={`Web oficial · ${association.website.replace(/^https?:\/\//, "")}`}
              onPress={() => open(association.website!)}
            />
          ) : null}
          {contacts.length === 0 && !association?.instagram_url && !association?.website ? (
            <Text style={{ fontSize: 12.5, color: theme.muted }}>
              Contacta al departamento de Jóvenes de tu asociación.
            </Text>
          ) : null}
        </View>
      )}

      <Text style={{ fontSize: 12, color: theme.muted, lineHeight: 17 }}>
        Puedes crear tu cuenta ahora sin club. Cuando tu club exista, tu director o un organizador te lo asignará.
      </Text>
      <Button fullWidth onPress={onContinueWithoutClub}>
        Continuar sin club por ahora
      </Button>
      <Button fullWidth variant="secondary" onPress={onBack}>
        Volver a buscar mi club
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 14 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
});
