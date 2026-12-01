import { useAppState } from "../state/AppState";

export function useCurrentCamporee() {
  const { camporee, updateCamporeeInfo, activities, registrations, emergencyReports } =
    useAppState();

  return {
    camporee,
    updateCamporeeInfo,
    activeActivitiesCount: activities.filter((a) => a.status === "now" && !a.cancelled).length,
    pendingRegistrationsCount: registrations.filter((r) => r.status === "pending").length,
    openIncidentsCount: emergencyReports.filter((e) => e.status !== "resolved").length,
  };
}
