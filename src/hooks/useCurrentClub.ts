import { useMemo } from "react";
import { clubsCatalog } from "../data";
import { useAppState } from "../state/AppState";

export function useCurrentClub() {
  const {
    user,
    rankedClubs,
    roster,
    clubCampSites,
    clubMenus,
    clubAnnouncements,
    registrations,
  } = useAppState();

  return useMemo(() => {
    const club = clubsCatalog.find((c) => c.id === user.clubId) || clubsCatalog[0];
    const sortedClubs = [...rankedClubs].sort((a, b) => b.score - a.score);
    const rankIndex = sortedClubs.findIndex((c) => c.id === club.id || c.name === club.name);
    // El ranking es del camporee: si el club no participa (o aún no empieza) no tiene puesto.
    const ranked = rankIndex >= 0 ? sortedClubs[rankIndex] : undefined;
    const members = roster.filter((m) => m.clubId === club.id || m.club === club.name);
    const campSite = clubCampSites.find((s) => s.clubId === club.id) || clubCampSites[0];
    const menus = clubMenus.filter((m) => m.clubId === club.id);
    const announcements = clubAnnouncements.filter((a) => a.clubId === club.id);
    const clubRegistrations = registrations.filter((r) => r.clubId === club.id);

    return {
      club,
      rank: rankIndex >= 0 ? rankIndex + 1 : null,
      ranked,
      members,
      campSite,
      menus,
      announcements,
      registrations: clubRegistrations,
    };
  }, [
    user.clubId,
    rankedClubs,
    roster,
    clubCampSites,
    clubMenus,
    clubAnnouncements,
    registrations,
  ]);
}
