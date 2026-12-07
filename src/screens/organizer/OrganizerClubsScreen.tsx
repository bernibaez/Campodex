import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Building2, CheckCircle2, Crown, Eye, EyeOff, KeyRound, Phone, Plus, Search, Trash2, UserCog } from "lucide-react-native";
import { useAppState } from "../../state/AppState";
import { Button, PageHeader, SectionTitle } from "../../components/ui";
import { SelectField } from "../../components/SelectField";
import { catalogService, type AssociationContact } from "../../services/catalogService";
import { adminService, friendlyAdminError, type AdminProfileRow } from "../../services/adminService";
import { isSupabaseConfigured } from "../../services/supabase";
import { storageService } from "../../services/storageService";
import { normalizeAssociationId } from "../../services/camporeeService";
import type { ClubType, DbAssociation, DbChurch, DbClub, DbZone } from "../../types";

const CLUB_TYPES: ClubType[] = ["Conquistadores", "Aventureros", "Guías Mayores"];

/** Organizador: crear clubes, nombrar directores y publicar contactos de alta de clubes. */
export function OrganizerClubsScreen() {
  const { theme, user, notify } = useAppState();
  const live = isSupabaseConfigured && !user.isDemoAccount;
  // El catálogo (asociaciones, zonas, iglesias) es público: la demo también lo lee.
  const catalog = isSupabaseConfigured;

  const [associations, setAssociations] = useState<DbAssociation[]>([]);
  const [assocId, setAssocId] = useState<string | null>(normalizeAssociationId(user.associationId) || null);
  const [zones, setZones] = useState<DbZone[]>([]);
  const [zoneId, setZoneId] = useState<string | null>(null);
  const [churches, setChurches] = useState<DbChurch[]>([]);
  const [churchesLoading, setChurchesLoading] = useState(false);
  const [clubs, setClubs] = useState<DbClub[]>([]);

  const [name, setName] = useState("");
  const [type, setType] = useState<ClubType>("Conquistadores");
  const [churchId, setChurchId] = useState<string | null>(null);
  const [director, setDirector] = useState("");
  const [dirMode, setDirMode] = useState<"new" | "existing">("new");
  const [dirName, setDirName] = useState("");
  const [dirEmail, setDirEmail] = useState("");
  const [dirPass, setDirPass] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [created, setCreated] = useState<{ club: string; director: string; email?: string; confirm?: boolean } | null>(null);
  const [demoClubs, setDemoClubs] = useState<{ name: string; church: string; director: string }[]>([]);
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
    if (!catalog) return;
    catalogService.associations().then(setAssociations).catch(() => undefined);
    if (!live) storageService.get<typeof demoClubs>("demo_org_clubs", []).then(setDemoClubs);
  }, [catalog, live]);

  useEffect(() => {
    setZones([]);
    setZoneId(null);
    if (!catalog || !assocId) return;
    catalogService.zones(assocId).then(setZones).catch(() => undefined);
    catalogService.contacts(assocId).then(setContacts).catch(() => undefined);
  }, [catalog, assocId]);

  useEffect(() => {
    setChurches([]);
    setClubs([]);
    setChurchId(null);
    if (!catalog || !assocId) return;
    catalogService.clubs(assocId, zoneId).then(setClubs).catch(() => undefined);
    if (zoneId) {
      setChurchesLoading(true);
      catalogService
        .churches(zoneId)
        .then(setChurches)
        .catch(() => undefined)
        .finally(() => setChurchesLoading(false));
    }
  }, [catalog, assocId, zoneId]);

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

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(dirEmail.trim());
  const passOk = dirPass.length >= 8 && /[A-Za-z]/.test(dirPass) && /\d/.test(dirPass);

  const generatePassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    let out = "";
    for (let i = 0; i < 10; i++) out += chars[Math.floor(Math.random() * chars.length)];
    // Garantiza al menos una letra y un número.
    setDirPass(`${out}${Math.floor(Math.random() * 8) + 2}`);
    setShowPass(true);
  };

  const createClub = () =>
    run(async () => {
      if (!assocId) throw new Error("Elige la asociación.");
      if (zones.length > 0 && !zoneId) throw new Error("Elige la zona.");
      if (name.trim().length < 3) throw new Error("Escribe el nombre del club.");
      if (churches.length > 0 && !churchId) throw new Error("Elige la iglesia madre del club.");
      if (dirMode === "new") {
        if (dirName.trim().split(/\s+/).length < 2) throw new Error("Escribe nombre y apellido del director.");
        if (!emailOk) throw new Error("Escribe un correo válido para el director.");
        if (!passOk) throw new Error("La contraseña temporal debe tener al menos 8 caracteres, con letras y números.");
      } else if (director.trim().length < 4) {
        throw new Error("Indica el director: su código (CQ-…, GM-…) o su correo.");
      }
      const churchName = churches.find((c) => c.id === churchId)?.name ?? "";

      if (!live) {
        // Demo: no se crean cuentas ni clubes reales.
        const entry = { name: name.trim(), church: churchName, director: dirMode === "new" ? dirName.trim() : director.trim() };
        const next = [entry, ...demoClubs];
        setDemoClubs(next);
        await storageService.set("demo_org_clubs", next);
        setCreated({ club: entry.name, director: entry.director, email: dirMode === "new" ? dirEmail.trim() : undefined });
      } else {
        let confirm = false;
        if (dirMode === "new") {
          const res = await adminService.createDirectorAccount({
            email: dirEmail,
            password: dirPass,
            fullName: dirName,
            associationId: assocId,
            zoneId,
            churchId,
          });
          confirm = res.needsConfirmation;
        }
        const res = await adminService.createClubWithDirector({
          associationId: assocId,
          zoneId,
          name,
          clubType: type,
          churchId,
          director: dirMode === "new" ? dirEmail.trim().toLowerCase() : director,
          tempPassword: dirMode === "new",
        });
        setCreated({ club: name.trim(), director: res.directorName, email: dirMode === "new" ? dirEmail.trim().toLowerCase() : undefined, confirm });
        setClubs(await catalogService.clubs(assocId, zoneId));
      }
      setName("");
      setDirector("");
      setDirName("");
      setDirEmail("");
      setDirPass("");
      setShowPass(false);
    }, live ? "Club creado y director nombrado" : "Demo: club creado (no se guarda en la base de datos)");

  const search = () =>
    run(async () => {
      setPeople(await adminService.searchProfiles(query));
    }, "Búsqueda lista");

  const clubOptions = useMemo(
    () => clubs.map((c) => ({ value: c.id, label: c.name, detail: c.club_type })),
    [clubs],
  );

  const inputStyle = [styles.input, { backgroundColor: theme.surface, borderColor: theme.line, color: theme.ink }];

  if (!catalog) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <PageHeader title="Clubes y directores" back />
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <Text style={{ color: theme.ink, fontSize: 13.5, lineHeight: 20 }}>
            Esta sección necesita la base de datos (asociaciones, zonas e iglesias). Configura Supabase en el
            archivo .env para usarla.
          </Text>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <PageHeader title="Clubes y directores" subtitle="Solo organizadores" back />
      {!live && (
        <View style={[styles.card, { backgroundColor: theme.accentSoft, borderColor: theme.line }]}>
          <Text style={{ color: theme.ink, fontSize: 12.5, lineHeight: 18 }}>
            Cuenta demo: puedes probar el formulario, pero no se crean clubes ni cuentas reales.
          </Text>
        </View>
      )}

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
        <Text style={[styles.label, { color: theme.ink }]}>Nombre del club</Text>
        <TextInput value={name} onChangeText={setName} placeholder="Ej. Leones de Judá" placeholderTextColor={theme.muted} style={inputStyle} />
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

        {!assocId || (zones.length > 0 && !zoneId) ? (
          <Text style={{ fontSize: 12.5, color: theme.muted }}>
            Elige {assocId ? "la zona" : "la asociación y la zona"} arriba para ver sus iglesias.
          </Text>
        ) : (
          <SelectField
            label="Iglesia madre"
            placeholder={
              churchesLoading
                ? "Cargando iglesias…"
                : churches.length
                  ? "¿De qué iglesia proviene el club?"
                  : "Sin iglesias registradas en esta zona"
            }
            value={churchId}
            searchable
            options={churches.map((c) => ({ value: c.id, label: c.name, detail: c.district?.name }))}
            onChange={setChurchId}
          />
        )}

        <Text style={[styles.label, { color: theme.ink, marginTop: 4 }]}>Director del club</Text>
        <View style={[styles.seg, { backgroundColor: theme.bg, borderColor: theme.line }]}>
          {([
            ["new", "Cuenta nueva"],
            ["existing", "Ya tiene cuenta"],
          ] as const).map(([k, lbl]) => (
            <Pressable
              key={k}
              onPress={() => setDirMode(k)}
              style={[styles.segBtn, dirMode === k && { backgroundColor: theme.surface, borderColor: theme.line }]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: "700", color: dirMode === k ? theme.ink : theme.muted }}>{lbl}</Text>
            </Pressable>
          ))}
        </View>

        {dirMode === "new" ? (
          <>
            <TextInput value={dirName} onChangeText={setDirName} placeholder="Nombre y apellido del director" placeholderTextColor={theme.muted} style={inputStyle} />
            <TextInput
              value={dirEmail}
              onChangeText={setDirEmail}
              placeholder="Correo del director"
              placeholderTextColor={theme.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={inputStyle}
            />
            <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
              <TextInput
                value={dirPass}
                onChangeText={setDirPass}
                placeholder="Contraseña temporal"
                placeholderTextColor={theme.muted}
                secureTextEntry={!showPass}
                autoCapitalize="none"
                autoCorrect={false}
                style={[inputStyle, { flex: 1 }]}
              />
              <Pressable onPress={() => setShowPass((v) => !v)} accessibilityLabel={showPass ? "Ocultar contraseña" : "Mostrar contraseña"} style={styles.iconBtn}>
                {showPass ? <EyeOff size={18} color={theme.muted} /> : <Eye size={18} color={theme.muted} />}
              </Pressable>
              <Button size="sm" variant="secondary" onPress={generatePassword}>
                <KeyRound size={14} color={theme.ink} />
                <Text style={{ fontSize: 12, fontWeight: "700", color: theme.ink }}>Generar</Text>
              </Button>
            </View>
            <Text style={{ fontSize: 11.5, color: dirPass && !passOk ? theme.danger : theme.muted, lineHeight: 16 }}>
              Mínimo 8 caracteres, con letras y números. Compártela con el director: al entrar por primera vez, la app le
              pedirá cambiarla por una suya.
            </Text>
          </>
        ) : (
          <>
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
              Para alguien que ya se registró en CampoDex. Queda a cargo del club y aprueba a los miembros que se registren.
            </Text>
          </>
        )}

        <Button fullWidth disabled={busy} onPress={createClub}>
          <Plus size={15} color={theme.primaryInk} />
          <Text style={{ color: theme.primaryInk, fontWeight: "700" }}>Crear club y nombrar director</Text>
        </Button>
        {busy && <ActivityIndicator color={theme.secondary} />}

        {created && (
          <View style={[styles.done, { backgroundColor: theme.secondarySoft, borderColor: theme.line }]}>
            <CheckCircle2 size={18} color={theme.secondary} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontWeight: "800", color: theme.ink }}>{created.club} creado</Text>
              <Text style={{ fontSize: 12.5, color: theme.ink, lineHeight: 18 }}>
                Director: {created.director}
                {created.email ? ` · entra con ${created.email} y la contraseña temporal que escribiste.` : "."}
              </Text>
              {created.confirm && (
                <Text style={{ fontSize: 12, color: theme.muted, lineHeight: 17 }}>
                  Antes debe confirmar su correo: Supabase le envió un enlace.
                </Text>
              )}
            </View>
          </View>
        )}

        {live && clubs.length > 0 && (
          <Text style={{ fontSize: 12, color: theme.muted }}>
            {clubs.length} club(es) en {zones.find((z) => z.id === zoneId)?.name ?? association?.code ?? "la selección"}:{" "}
            {clubs.map((c) => c.name).join(", ")}
          </Text>
        )}
        {!live && demoClubs.length > 0 && (
          <Text style={{ fontSize: 12, color: theme.muted }}>
            Creados en la demo: {demoClubs.map((c) => `${c.name}${c.church ? ` (${c.church})` : ""} · ${c.director}`).join("; ")}
          </Text>
        )}
      </View>

      {live && (
      <>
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
      </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 12, paddingBottom: 40 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10 },
  input: { minHeight: 46, borderWidth: 1, borderRadius: 12, paddingHorizontal: 13, fontSize: 14 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  label: { fontSize: 12.5, fontWeight: "700" },
  seg: { flexDirection: "row", borderWidth: 1, borderRadius: 12, padding: 3 },
  segBtn: { flex: 1, minHeight: 36, borderRadius: 9, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "transparent" },
  iconBtn: { width: 40, height: 46, alignItems: "center", justifyContent: "center" },
  done: { flexDirection: "row", gap: 10, borderWidth: 1, borderRadius: 12, padding: 12 },
  person: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: 12, padding: 10 },
});
