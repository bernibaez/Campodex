import React, { useState } from "react";
import { Pressable, ScrollView, Share, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Download,
  FileText,
  Lock,
  Map,
  MapPin,
  Megaphone,
  ShieldAlert,
  Sparkles,
  TentTree,
  Users,
  XCircle,
} from "lucide-react-native";
import { pastCamporees } from "../../data";
import { useAppState } from "../../state/AppState";
import { usePermissions } from "../../permissions";
import { Button, ListRow, PageHeader, SectionTitle } from "../../components/ui";

type ManageTab = "registrations" | "camporee" | "safety" | "admin";

export function OrganizerManagementScreen() {
  const {
    theme,
    camporee,
    updateCamporeeInfo,
    registrations,
    reviewRegistrationRequest,
    emergencyReports,
    updateEmergencyIncidentStatus,
    auditLogs,
    addMapLocation,
    navigate,
    notify,
    specialties,
    rankedClubs,
    roster,
  } = useAppState();
  const { can } = usePermissions();

  const [tab, setTab] = useState<ManageTab>("registrations");
  const [campName, setCampName] = useState(camporee.name);
  const [campMotto, setCampMotto] = useState(camporee.motto);
  const [newMarkerName, setNewMarkerName] = useState("");
  const [newMarkerShort, setNewMarkerShort] = useState("");

  const pendingRegs = registrations.filter((r) => r.status === "pending");
  const pendingSpecs = specialties.filter((s) => s.validationStatus === "pending").length;
  const canViewMedical = can("emergencies.view_medical");

  const handleExportReport = async () => {
    const summary = `Reporte Campodex · ${camporee.name}\nParticipantes: ${camporee.participantsCount}\nClubes: ${camporee.clubsCount}\nValidados en muestra: ${roster.filter((r) => r.checkedIn).length}/${roster.length}\nIncidentes: ${emergencyReports.length}\nRegistros de auditoría: ${auditLogs.length}`;
    try {
      await Share.share({ title: `Reporte ${camporee.name}`, message: summary });
    } catch {
      notify("Reporte operativo preparado para exportación");
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Gestión"
        subtitle="Administración integral del camporee"
      />

      {/* Categorized Administrative Tabs */}
      <View style={[styles.seg, { backgroundColor: theme.surface2 }]}>
        {(
          [
            ["registrations", "Clubes"],
            ["camporee", "Camporee"],
            ["safety", "Seguridad"],
            ["admin", "Reportes"],
          ] as const
        ).map(([k, lbl]) => {
          const active = tab === k;
          return (
            <Pressable
              key={k}
              onPress={() => setTab(k)}
              style={[styles.segBtn, active && { backgroundColor: theme.surface }]}
            >
              <Text
                style={{
                  fontSize: 11.5,
                  fontWeight: active ? "700" : "500",
                  color: active ? theme.ink : theme.muted,
                }}
              >
                {lbl}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {tab === "registrations" && (
        <View style={{ gap: 14 }}>
          <SectionTitle
            title="Solicitudes de inscripción"
            action={`${pendingRegs.length} pendientes`}
          />
          {registrations.map((req) => (
            <View
              key={req.id}
              style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ fontSize: 10, fontWeight: "700", color: theme.secondary }}>
                  {req.associationName.toUpperCase()} · {req.submittedAt}
                </Text>
                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor:
                        req.status === "approved"
                          ? theme.secondarySoft
                          : req.status === "rejected"
                            ? theme.dangerSoft
                            : theme.accentSoft,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: "700",
                      color:
                        req.status === "approved"
                          ? theme.secondary
                          : req.status === "rejected"
                            ? theme.danger
                            : theme.amber,
                    }}
                  >
                    {req.status === "approved"
                      ? "APROBADA"
                      : req.status === "rejected"
                        ? "OBSERVADA"
                        : "PENDIENTE"}
                  </Text>
                </View>
              </View>
              <Text style={{ fontSize: 15, fontWeight: "700", color: theme.ink, marginTop: 4 }}>
                {req.clubName} ({req.memberCount} miembros)
              </Text>
              <Text style={{ fontSize: 12, color: theme.muted, marginTop: 2 }}>
                Enviado por {req.submittedBy} · Pago: {req.paymentStatus}
              </Text>
              <Text style={{ fontSize: 12, color: theme.ink, marginTop: 6 }}>
                Integrantes: {req.memberNames.join(", ")}
              </Text>
              {req.status === "pending" && (
                <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
                  <Button
                    size="sm"
                    style={{ flex: 1 }}
                    onPress={() => reviewRegistrationRequest(req.id, "approved")}
                  >
                    <CheckCircle2 size={14} color={theme.primaryInk} />
                    <Text style={{ color: theme.primaryInk, fontSize: 12, fontWeight: "600" }}>
                      Aprobar
                    </Text>
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    style={{ flex: 1 }}
                    onPress={() => reviewRegistrationRequest(req.id, "rejected")}
                  >
                    <XCircle size={14} color={theme.danger} />
                    <Text style={{ color: theme.danger, fontSize: 12, fontWeight: "600" }}>
                      Observar
                    </Text>
                  </Button>
                </View>
              )}
            </View>
          ))}

          <SectionTitle title="Módulos operativos" />
          <View style={[styles.groupCard, { backgroundColor: theme.surface, borderColor: theme.line }]}>
            <ListRow
              grouped
              icon={<Users size={17} color={theme.secondary} />}
              title="Clubes y directores"
              detail="Crear clubes, nombrar directores y publicar contactos"
              onPress={() => navigate("org-clubs")}
            />
            <View style={[styles.divider, { backgroundColor: theme.line }]} />
            <ListRow
              grouped
              icon={<Users size={17} color={theme.secondary} />}
              title="Directorio de asociaciones y clubes"
              detail={`${camporee.clubsCount} clubes · ${roster.length} en muestra`}
              onPress={() => navigate("organizer-roster")}
            />
            <View style={[styles.divider, { backgroundColor: theme.line }]} />
            <ListRow
              grouped
              icon={<Award size={17} color={theme.secondary} />}
              title="Publicar y gestionar especialidades"
              detail={`${specialties.length} activas · Inscripción abierta a acampantes y directores`}
              badge={pendingSpecs > 0 ? `${pendingSpecs} pend.` : undefined}
              onPress={() => navigate("specialties")}
            />
            <View style={[styles.divider, { backgroundColor: theme.line }]} />
            <ListRow
              grouped
              icon={<Sparkles size={17} color={theme.secondary} />}
              title="Competencias, inspecciones y validaciones"
              detail={`${rankedClubs.length} clubes evaluados`}
              onPress={() => navigate("organizer-eval")}
            />
            <View style={[styles.divider, { backgroundColor: theme.line }]} />
            <ListRow
              grouped
              icon={<Megaphone size={17} color={theme.secondary} />}
              title="Publicaciones y alertas segmentadas"
              detail="Noticias oficiales, horarios y comunicados"
              onPress={() => navigate("organizer-content")}
            />
            <View style={[styles.divider, { backgroundColor: theme.line }]} />
            <ListRow
              grouped
              icon={<Map size={17} color={theme.secondary} />}
              title="Abrir CampMaps en vivo"
              detail="Zonas de clubes, servicios y fotos"
              onPress={() => navigate("map")}
            />
          </View>
        </View>
      )}

      {tab === "camporee" && (
        <View style={{ gap: 14 }}>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 11 }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <TentTree size={16} color={theme.secondary} />
              <Text style={{ fontSize: 14.5, fontWeight: "700", color: theme.ink }}>
                Configuración del camporee activo
              </Text>
            </View>
            <TextInput
              value={campName}
              onChangeText={setCampName}
              placeholder="Nombre del camporee"
              placeholderTextColor={theme.muted}
              style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
            />
            <TextInput
              value={campMotto}
              onChangeText={setCampMotto}
              placeholder="Lema oficial"
              placeholderTextColor={theme.muted}
              style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
            />
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13.5, fontWeight: "600", color: theme.ink }}>
                  Inscripciones abiertas
                </Text>
                <Text style={{ fontSize: 11.5, color: theme.muted }}>
                  Permite a los directores enviar nuevas solicitudes
                </Text>
              </View>
              <Switch
                value={Boolean(camporee.registrationsOpen)}
                onValueChange={(v) => {
                  updateCamporeeInfo({ registrationsOpen: v });
                }}
              />
            </View>
            <Button
              fullWidth
              onPress={() =>
                updateCamporeeInfo({
                  name: campName.trim() || camporee.name,
                  motto: campMotto.trim() || camporee.motto,
                })
              }
            >
              Guardar configuración
            </Button>
          </View>

          {/* Map Marker Publisher */}
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 10 }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <MapPin size={16} color={theme.secondary} />
              <Text style={{ fontSize: 14.5, fontWeight: "700", color: theme.ink }}>
                Gestión del mapa · Agregar marcador
              </Text>
            </View>
            <TextInput
              value={newMarkerName}
              onChangeText={setNewMarkerName}
              placeholder="Ej. Estación de hidratación sur"
              placeholderTextColor={theme.muted}
              style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
            />
            <TextInput
              value={newMarkerShort}
              onChangeText={setNewMarkerShort}
              placeholder="Etiqueta corta (ej. Agua Sur)"
              placeholderTextColor={theme.muted}
              style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
            />
            <Button
              size="sm"
              variant="secondary"
              onPress={() => {
                if (!newMarkerName.trim()) return;
                addMapLocation({
                  name: newMarkerName.trim(),
                  shortLabel: newMarkerShort.trim() || newMarkerName.trim().slice(0, 12),
                  category: "Servicios",
                  type: "hydration",
                  x: 58,
                  y: 66,
                  distanceMeters: 180,
                  walkMinutes: 2,
                  hours: "24 horas",
                  description: "Marcador publicado por coordinación de mapa.",
                  amenities: ["Servicio habilitado"],
                });
                setNewMarkerName("");
                setNewMarkerShort("");
              }}
            >
              Publicar marcador en CampMaps
            </Button>
          </View>

          <SectionTitle title="Camporees anteriores" />
          {pastCamporees.map((pc) => (
            <View
              key={pc.id}
              style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}
            >
              <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>{pc.name}</Text>
              <Text style={{ fontSize: 12, color: theme.muted, marginTop: 2 }}>
                {pc.location} · Año {pc.year}
              </Text>
            </View>
          ))}
        </View>
      )}

      {tab === "safety" && (
        <View style={{ gap: 12 }}>
          <View
            style={[
              styles.noticeBox,
              { backgroundColor: theme.dangerSoft, borderColor: `${theme.danger}35` },
            ]}
          >
            <ShieldAlert size={16} color={theme.danger} />
            <Text style={{ flex: 1, fontSize: 12, color: theme.danger, lineHeight: 17 }}>
              Entorno de demostración: todos los incidentes son simulados y protegidos por permisos específicos (`emergencies.view_medical`).
            </Text>
          </View>

          {emergencyReports.map((rep) => (
            <View
              key={rep.id}
              style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 8 }]}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                  <AlertTriangle
                    size={13}
                    color={rep.severity === "Alta" ? theme.danger : theme.amber}
                  />
                  <Text style={{ fontSize: 10.5, fontWeight: "700", color: theme.ink }}>
                    {rep.type.toUpperCase()} · PRIORIDAD {rep.severity.toUpperCase()}
                  </Text>
                </View>
                <Text
                  style={{
                    fontSize: 10.5,
                    fontWeight: "700",
                    color:
                      rep.status === "resolved"
                        ? theme.secondary
                        : rep.status === "in_progress"
                          ? theme.amber
                          : theme.danger,
                  }}
                >
                  {rep.status === "resolved"
                    ? "RESUELTO"
                    : rep.status === "in_progress"
                      ? "EN ATENCIÓN"
                      : "ABIERTO"}
                </Text>
              </View>

              <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>{rep.summary}</Text>
              <Text style={{ fontSize: 12, color: theme.muted }}>
                Reportado por {rep.reporterName} ({rep.clubName}) · {rep.createdAt}
              </Text>
              <Text style={{ fontSize: 12, color: theme.secondary }}>
                Ubicación: {rep.locationSharedWithConsent ? rep.locationLabel : "No compartida"}
              </Text>

              {rep.medicalNotes ? (
                canViewMedical ? (
                  <View style={[styles.medBox, { backgroundColor: theme.bg }]}>
                    <Text style={{ fontSize: 11.5, color: theme.ink }}>
                      <Text style={{ fontWeight: "700" }}>Nota médica autorizada: </Text>
                      {rep.medicalNotes}
                    </Text>
                  </View>
                ) : (
                  <View style={[styles.medBox, { backgroundColor: theme.bg, flexDirection: "row", gap: 6 }]}>
                    <Lock size={12} color={theme.muted} />
                    <Text style={{ fontSize: 11.5, color: theme.muted }}>
                      Información médica restringida a personal de salud autorizado.
                    </Text>
                  </View>
                )
              ) : null}

              {rep.status !== "resolved" && (
                <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
                  {rep.status === "open" && (
                    <Button
                      size="sm"
                      variant="secondary"
                      style={{ flex: 1 }}
                      onPress={() =>
                        updateEmergencyIncidentStatus(rep.id, "in_progress", "Equipo Médico / Seguridad")
                      }
                    >
                      Atender
                    </Button>
                  )}
                  <Button
                    size="sm"
                    style={{ flex: 1 }}
                    onPress={() => updateEmergencyIncidentStatus(rep.id, "resolved")}
                  >
                    Marcar resuelto
                  </Button>
                </View>
              )}
            </View>
          ))}
        </View>
      )}

      {tab === "admin" && (
        <View style={{ gap: 14 }}>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 10 }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <FileText size={16} color={theme.secondary} />
              <Text style={{ fontSize: 14.5, fontWeight: "700", color: theme.ink }}>
                Reportes ejecutivos
              </Text>
            </View>
            <Text style={{ fontSize: 12.5, color: theme.muted, lineHeight: 18 }}>
              Genera un resumen consolidado de asistencia, inscripciones aprobadas, evaluaciones de competencias e incidentes registrados.
            </Text>
            <Button fullWidth variant="secondary" onPress={handleExportReport}>
              <Download size={15} color={theme.ink} />
              <Text style={{ color: theme.ink, fontWeight: "600" }}>Exportar reporte operativo</Text>
            </Button>
          </View>

          <SectionTitle title="Registro de auditoría" action={`${auditLogs.length} eventos`} />
          <View style={{ gap: 8 }}>
            {auditLogs.slice(0, 12).map((log) => (
              <View
                key={log.id}
                style={[styles.auditRow, { backgroundColor: theme.surface, borderColor: theme.line }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 10.5, fontWeight: "700", color: theme.secondary }}>
                    {log.action} · {log.timestamp}
                  </Text>
                  <Text style={{ fontSize: 13, fontWeight: "600", color: theme.ink, marginTop: 2 }}>
                    {log.resource}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: theme.muted }}>Por {log.actorName}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 32 },
  seg: { flexDirection: "row", padding: 3, borderRadius: 12 },
  segBtn: {
    flex: 1,
    minHeight: 36,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  card: { borderRadius: 14, borderWidth: 1, padding: 14 },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  groupCard: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: 62 },
  input: {
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
  noticeBox: {
    flexDirection: "row",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  medBox: { padding: 10, borderRadius: 10 },
  auditRow: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
});
