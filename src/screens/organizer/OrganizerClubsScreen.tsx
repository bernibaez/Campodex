import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Building2, Crown, Phone, Plus, Search, Trash2, UserCog } from "lucide-react-native";
import { useAppState } from "../../state/AppState";
import { Button, PageHeader, SectionTitle } from "../../components/ui";
import { SelectField } from "../../components/SelectField";
import { catalogService, type AssociationContact } from "../../services/catalogService";
import { adminService, friendlyAdminError, type AdminProfileRow } from "../../services/adminService";
import { isSupabaseConfigured } from "../../services/supabase";
import { normalizeAssociationId } from "../../services/camporeeService";
import type { ClubType, DbAssociation, DbChurch, DbClub, DbZone } from "../../types";

const CLUB_TYPES: ClubType[] = ["Conquistadores", "Aventureros", "Guías Mayores"];

/** Organizador: crear clubes, nombrar directores y publicar contactos de alta de clubes. */
export function OrganizerClubsScreen() {
  const { theme, user, notify } = useAppState();
  const live = isSupabaseConfigured && !user.isDemoAccount;

  const [associations, setAssociations] = useState<DbAssociation[]>([]);
  const [assocId, setAssocId] = useState<string | null>(normalizeAssociationId(user.associationId) || null);
  const [zones, setZones] = useState<DbZone[]>([]);
  const [zoneId, setZoneId] = useState<string | null>(null);
  const [churches, setChurches] = useState<DbChurch[]>([]);
  const [clubs, setClubs] = useState<DbClub[]>([]);

  const [name, setName] = useState("");
  const [type, setType] = useState<ClubType>("Conquistadores");
  const [churchId, setChurchId] = useState<string | null>(null);
  const [director, setDirector] = useState("");
  const [busy, setBusy] = useState(false);

  const [query, setQuery] = useState("");
  const [people, setPeople] = useState<AdminProfileRow[] | null>(null);
  const [assignClub, setAssignClub] = useState<string | null>(null);

  const [contacts, setContacts] = useState<AssociationContact[]>([]);
  const [cName, setCName] = useState("");
  const [cRole, setCRole] = useState("");
  const [cPhone, setCPhone] = useState("");
  const [cEmail, setCEmail] = useState("");

  const association = associations.find((a) => a.id === assocId) ?? null;

  useEffect(() => {
    if (!live) return;
    catalogService.associations().then(setAssociations).catch(() => undefined);
  }, [live]);

  useEffect(() => {
    setZones([]);
    setZoneId(null);
    if (!live || !assocId) return;
    catalogService.zones(assocId).then(setZones).catch(() => undefined);
    catalogService.contacts(assocId).then(setContacts).catch(() => undefined);
  }, [live, assocId]);

  useEffect(() => {
    setChurches([]);
    setClubs([]);
    setChurchId(null);
    if (!live || !assocId) return;
    catalogService.clubs(assocId, zoneId).then(setClubs).catch(() => undefined);
    if (zoneId) catalogService.churches(zoneId).then(setChurches).catch(() => undefined);
  }, [live, assocId, zoneId]);

  const run = async (fn: () => Promise<void>, ok: string) => {
    setBusy(true);
    try {
      await fn();
      notify(ok);
    } catch (e) {
      notify(friendlyAdminError(e));
    } finally {
      setBusy(false);
    }
  };

  const createClub = () =>
    run(async () => {
      if (!assocId) throw new Error("Elige la asociación.");
      if (zones.length > 0 && !zoneId) throw new Error("Elige la zona.");
      if (name.trim().length < 3) throw new Error("Escribe el nombre del club.");
      if (director.trim().length < 4) throw new Error("Indica el director: su código (CQ-…, GM-…) o su correo.");
      await adminService.createClubWithDirector({ associationId: assocId, zoneId, name, clubType: type, churchId, director });
      setName("");
      setDirector("");
      setClubs(await catalogService.clubs(assocId, zoneId));
    }, "Club creado y director nombrado");

  const search = () =>
    run(async () => {
      setPeople(await adminService.searchProfiles(query));
    }, "Búsqueda lista");

  const clubOptions = useMemo(
    () => clubs.map((c) => ({ value: c.id, label: c.name, detail: c.club_type })),
    [clubs],
  );

  const inputStyle = [styles.input, { backgroundColor: theme.surface, borderColor: theme.line, color: theme.ink }];

  if (!live) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <PageHeader title="Clubes y directores" back />
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <Text style={{ color: theme.ink, fontSize: 13.5, lineHeight: 20 }}>
            Esta sección trabaja directamente sobre la base de datos. Entra con una cuenta real de
            organizador para crear clubes, nombrar directores y publicar contactos.
          </Text>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <PageHeader title="Clubes y directores" subtitle="Solo organizadores" back />

      <SelectField
        label="Asociación"
        placeholder="Elige la asociación"
        value={assocId}
        options={associations.map((a) => ({ value: a.id, label: a.name, detail: a.code }))}
        onChange={setAssocId}
      />
      {zones.length > 0 && (
        <SelectField
          label="Zona"
          placeholder="Elige la zona"
          value={zoneId}
          options={zones.map((z) => ({ value: z.id, label: z.name }))}
          onChange={setZoneId}
        />
      )}

      {/* ---------- Crear club ---------- */}
      <SectionTitle title="Crear un club nuevo" />
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <TextInput value={name} onChangeText={setName} placeholder="Nombre del club" placeholderTextColor={theme.muted} style={inputStyle} />
        <View style={styles.chips}>
          {CLUB_TYPES.map((t) => (
            <Pressable
              key={t}
              onPress={() => setType(t)}
              style={[styles.chip, { borderColor: type === t ? theme.primary : theme.line, backgroundColor: type === t ? theme.primary : theme.surface }]}
            >
              <Text style={{ fontSize: 12, fontWeight: "700", color: type === t ? theme.primaryInk : theme.ink }}>{t}</Text>
            </Pressable>
          ))}
        </View>
        {zoneId && (
          <SelectField
            label="Iglesia sede (opcional)"
            placeholder="¿Dónde se reúne?"
            value={churchId}
            searchable
            options={churches.map((c) => ({ value: c.id, label: c.name, detail: c.district?.name }))}
            onChange={setChurchId}
          />
        )}
        <Text style={{ fontSize: 12.5, fontWeight: "700", color: theme.ink, marginTop: 4 }}>Director del club</Text>
        <TextInput
          value={director}
          onChangeText={setDirector}
          placeholder="Código (GM-2026-…) o correo del director"
          placeholderTextColor={theme.muted}
          autoCapitalize="none"
          autoCorrect={false}
          style={inputStyle}
        />
        <Text style={{ fontSize: 11.5, color: theme.muted, lineHeight: 16 }}>
          El director debe tener cuenta en CampoDex. Queda a cargo del club y aprueba a los miembros que se registren.
        </Text>
        <Button fullWidth disabled={busy} onPress={createClub}>
          <Plus size={15} color={theme.primaryInk} />
          <Text style={{ color: theme.primaryInk, fontWeight: "700" }}>Crear club y nombrar director</Text>
        </Button>
        {clubs.length > 0 && (
          <Text style={{ fontSize: 12, color: theme.muted }}>
            {clubs.length} club(es) en {zones.find((z) => z.id === zoneId)?.name ?? association?.code ?? "la selección"}:{" "}
            {clubs.map((c) => c.name).join(", ")}
          </Text>
        )}
      </View>

      {/* ---------- Personas: director y club ---------- */}
      <SectionTitle title="Nombrar director o asignar club" />
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={search}
            placeholder="Nombre, correo o código"
            placeholderTextColor={theme.muted}
            style={[inputStyle, { flex: 1 }]}
          />
          <Button size="sm" disabled={busy} onPress={search}>
            <Search size={16} color={theme.primaryInk} />
          </Button>
        </View>
        {clubs.length > 0 && (
          <SelectField
            label="Club para asignar"
            placeholder="Club de la zona elegida"
            value={assignClub}
            options={clubOptions}
            onChange={setAssignClub}
          />
        )}
        {busy && <ActivityIndicator color={theme.secondary} />}
        {people?.length === 0 && <Text style={{ color: theme.muted, fontSize: 13 }}>Sin resultados.</Text>}
        {people?.map((p) => (
          <View key={p.id} style={[styles.person, { borderColor: theme.line }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: "700", color: theme.ink }}>{p.full_name}</Text>
              <Text style={{ fontSize: 12, color: theme.muted }}>
                {p.unique_code} · {p.club?.name ?? "Sin club"} ·{" "}
                {p.role === "club_director" ? "Director" : p.role === "organizer" ? "Organizador" : "Acampante"}
              </Text>
            </View>
            {p.role !== "organizer" && (
              <View style={{ gap: 6 }}>
                <Button
                  size="sm"
                  variant={p.role === "club_director" ? "secondary" : "soft"}
                  disabled={busy || (!p.club_id && p.role !== "club_director")}
                  onPress={() =>
                    run(async () => {
                      await adminService.setDirector(p.id, p.role !== "club_director");
                      setPeople(await adminService.searchProfiles(query));
                    }, p.role === "club_director" ? "Director retirado" : "Director nombrado")
                  }
                >
                  <Crown size={13} color={theme.secondary} />
                  <Text style={{ fontSize: 12, fontWeight: "700", color: theme.ink }}>
                    {p.role === "club_director" ? "Quitar director" : "Hacer director"}
                  </Text>
                </Button>
                {assignClub && (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={busy}
                    onPress={() =>
                      run(async () => {
                        await adminService.setMemberClub(p.id, assignClub);
                        setPeople(await adminService.searchProfiles(query));
                      }, "Club asignado")
                    }
                  >
                    <UserCog size={13} color={theme.ink} />
                    <Text style={{ fontSize: 12, fontWeight: "700", color: theme.ink }}>Asignar club</Text>
                  </Button>
                )}
              </View>
            )}
          </View>
        ))}
        <Text style={{ fontSize: 11.5, color: theme.muted }}>
          Cada club tiene un solo director. Para hacer director a alguien, primero debe pertenecer al club.
        </Text>
      </View>

      {/* ---------- Contactos ---------- */}
      <SectionTitle title="Contactos para dar de alta clubes" />
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <Text style={{ fontSize: 12.5, color: theme.muted, lineHeight: 18 }}>
          Los ve quien no encuentra su club al registrarse en {association?.name ?? "esta asociación"}.
        </Text>
        {contacts.map((c) => (
          <View key={c.id} style={[styles.person, { borderColor: theme.line }]}>
            <Phone size={15} color={theme.secondary} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: "700", color: theme.ink }}>{c.name}</Text>
              <Text style={{ fontSize: 12, color: theme.muted }}>
                {[c.role_label, c.whatsapp ?? c.phone, c.email].filter(Boolean).join(" · ")}
              </Text>
            </View>
            <Pressable
              onPress={() =>
                run(async () => {
                  await adminService.deleteContact(c.id);
                  setContacts(await catalogService.contacts(assocId!));
                }, "Contacto eliminado")
              }
              accessibilityLabel={`Eliminar ${c.name}`}
            >
              <Trash2 size={16} color={theme.danger} />
            </Pressable>
          </View>
        ))}
        <TextInput value={cName} onChangeText={setCName} placeholder="Nombre" placeholderTextColor={theme.muted} style={inputStyle} />
        <TextInput value={cRole} onChangeText={setCRole} placeholder="Cargo (ej. Director de Jóvenes)" placeholderTextColor={theme.muted} style={inputStyle} />
        <TextInput value={cPhone} onChangeText={setCPhone} placeholder="WhatsApp / teléfono" keyboardType="phone-pad" placeholderTextColor={theme.muted} style={inputStyle} />
        <TextInput value={cEmail} onChangeText={setCEmail} placeholder="Correo" keyboardType="email-address" autoCapitalize="none" placeholderTextColor={theme.muted} style={inputStyle} />
        <Button
          fullWidth
          variant="soft"
          disabled={busy || cName.trim().length < 2 || !assocId}
          onPress={() =>
            run(async () => {
              await adminService.addContact({
                associationId: assocId!,
                name: cName,
                roleLabel: cRole.trim() || null,
                phone: cPhone.trim() || null,
                whatsapp: cPhone.trim() || null,
                email: cEmail.trim() || null,
              });
              setCName("");
              setCRole("");
              setCPhone("");
              setCEmail("");
              setContacts(await catalogService.contacts(assocId!));
            }, "Contacto publicado")
          }
        >
          <Building2 size={15} color={theme.secondary} />
          <Text style={{ color: theme.secondary, fontWeight: "700" }}>Publicar contacto</Text>
        </Button>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 12, paddingBottom: 40 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  input: { minHeight: 46, borderWidth: 1, borderRadius: 12, paddingHorizontal: 13, fontSize: 14 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  person: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: 12, padding: 10 },
});
