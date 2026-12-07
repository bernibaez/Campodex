import React from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { RoleBasedLayout } from "./src/layouts/AppShell";
import { AuthProvider, useAppState } from "./src/state/AppState";
import { PermissionProvider, ProtectedRoute } from "./src/permissions";
import { SkeletonBox } from "./src/components/Motion";
import { AuthFlow } from "./src/screens/auth/AuthFlow";
import { FirstLoginScreen } from "./src/screens/auth/FirstLoginScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { AgendaScreen } from "./src/screens/AgendaScreen";
import { MapScreen } from "./src/screens/MapScreen";
import { ExploreScreen } from "./src/screens/ExploreScreen";
import { ProfileScreen } from "./src/screens/ProfileScreen";
import { CredentialScreen } from "./src/screens/CredentialScreen";
import { AttendanceScreen } from "./src/screens/AttendanceScreen";
import { SpecialtiesScreen } from "./src/screens/SpecialtiesScreen";
import { CamporeeWorkshopsScreen } from "./src/screens/CamporeeWorkshopsScreen";
import { RankingScreen } from "./src/screens/RankingScreen";
import { PassportScreen } from "./src/screens/PassportScreen";
import { MasterGuideFolderScreen } from "./src/screens/MasterGuideFolderScreen";
import { CommunityScreen } from "./src/screens/CommunityScreen";
import { ClubScreen } from "./src/screens/ClubScreen";
import { NotificationsScreen } from "./src/screens/NotificationsScreen";
import { LostFoundScreen } from "./src/screens/LostFoundScreen";
import { FoodScreen } from "./src/screens/FoodScreen";
import { EmergencyScreen } from "./src/screens/EmergencyScreen";
import { DevotionalScreen } from "./src/screens/DevotionalScreen";
import { CertificatesScreen } from "./src/screens/CertificatesScreen";
import { SettingsScreen } from "./src/screens/SettingsScreen";
import { AboutScreen } from "./src/screens/AboutScreen";
import { AccountTypesScreen } from "./src/screens/AccountTypesScreen";
import { HonorAwardScreen } from "./src/screens/HonorAwardScreen";
import { OrganizerClubsScreen } from "./src/screens/organizer/OrganizerClubsScreen";
import { CamporeesScreen } from "./src/screens/CamporeesScreen";
import { CamporeeDetailScreen } from "./src/screens/CamporeeDetailScreen";
import { LegalScreen } from "./src/screens/LegalScreen";
import { OrganizerDashboardScreen } from "./src/screens/organizer/OrganizerDashboardScreen";
import { OrganizerEventsScreen } from "./src/screens/organizer/OrganizerEventsScreen";
import { OrganizerManagementScreen } from "./src/screens/organizer/OrganizerManagementScreen";
import { ScannerScreen } from "./src/screens/organizer/ScannerScreen";
import { OrganizerRosterScreen } from "./src/screens/organizer/OrganizerRosterScreen";
import { OrganizerContentScreen } from "./src/screens/organizer/OrganizerContentScreen";
import { OrganizerEvaluationScreen } from "./src/screens/organizer/OrganizerEvaluationScreen";
import { DirectorDashboardScreen } from "./src/screens/director/DirectorDashboardScreen";
import { DirectorClubScreen } from "./src/screens/director/DirectorClubScreen";
import { DirectorManagementScreen } from "./src/screens/director/DirectorManagementScreen";
import { SocialScreen } from "./src/screens/social/SocialScreen";
import { PersonProfileScreen } from "./src/screens/social/PersonProfileScreen";
import { ChatScreen } from "./src/screens/social/ChatScreen";
import { RanksScreen } from "./src/screens/social/RanksScreen";
import { ClassCardScreen } from "./src/screens/ClassCardScreen";
import { ClubRequestsScreen } from "./src/screens/director/ClubRequestsScreen";
import { CamporeeRosterScreen } from "./src/screens/director/CamporeeRosterScreen";
import { CamporeeGate } from "./src/screens/CamporeeGate";
import type { Screen } from "./src/types";

function ScreenRouter() {
  const { hydrated, theme, isAuthenticated, screen, role, user } = useAppState();

  if (!hydrated) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: theme.bg,
          padding: 24,
          justifyContent: "center",
          gap: 16,
        }}
      >
        <SkeletonBox width="45%" height={18} color={theme.surface2} />
        <SkeletonBox width="100%" height={200} borderRadius={18} color={theme.surface2} />
        <SkeletonBox width="100%" height={68} borderRadius={14} color={theme.surface2} />
        <SkeletonBox width="100%" height={68} borderRadius={14} color={theme.surface2} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return <AuthFlow />;
  }

  // Cuenta creada por un organizador con contraseña temporal: primero debe cambiarla.
  if (user.mustChangePassword && !user.isDemoAccount) {
    return <FirstLoginScreen />;
  }

  const renderScreen = (current: Screen) => {
    switch (current) {
      case "home":
        if (role === "organizer") return <OrganizerDashboardScreen />;
        // El director ve el Inicio del acampante; su panel está en «Mi club».
        return <HomeScreen />;
      case "agenda":
        return <AgendaScreen />;
      case "map":
        return <MapScreen />;
      case "explore":
        return <ExploreScreen />;
      case "profile":
        return <ProfileScreen />;
      case "credential":
        return <CredentialScreen />;
      case "attendance":
        return <AttendanceScreen />;
      case "specialties":
        return <SpecialtiesScreen />;
      case "ranking":
        return <RankingScreen />;
      case "passport":
        return <PassportScreen />;
      case "master-guide":
        return <MasterGuideFolderScreen />;
      case "community":
        return <CommunityScreen />;
      case "club":
        return <ClubScreen />;
      case "notifications":
        return <NotificationsScreen />;
      case "lost":
        return <LostFoundScreen />;
      case "food":
        return <FoodScreen />;
      case "emergency":
        return <EmergencyScreen />;
      case "devotional":
        return <DevotionalScreen />;
      case "certificates":
        return <CertificatesScreen />;
      case "settings":
        return <SettingsScreen />;
      case "camporees":
        return <CamporeesScreen />;
      case "camporee":
        return <CamporeeDetailScreen />;
      case "about":
        return <AboutScreen />;
      case "terms":
        return <LegalScreen slug="terminos" />;
      case "privacy":
        return <LegalScreen slug="privacidad" />;
      case "specialty-workshops":
        return <CamporeeWorkshopsScreen />;
      // Red social
      case "social":
        return <SocialScreen />;
      case "person":
        return <PersonProfileScreen />;
      case "chat":
        return <ChatScreen />;
      case "ranks":
        return <RanksScreen />;
      case "class-card":
        return <ClassCardScreen />;
      case "club-requests":
        return <ClubRequestsScreen />;
      case "camporee-roster":
        return <CamporeeRosterScreen />;
      case "honor-award":
        return <HonorAwardScreen />;
      case "account-types":
        return <AccountTypesScreen />;
      case "org-clubs":
        return <OrganizerClubsScreen />;
      // Organizador
      case "organizer":
        return <OrganizerDashboardScreen />;
      case "org-events":
        return <OrganizerEventsScreen />;
      case "org-manage":
        return <OrganizerManagementScreen />;
      case "scanner":
        return <ScannerScreen />;
      case "organizer-roster":
        return <OrganizerRosterScreen />;
      case "organizer-content":
        return <OrganizerContentScreen />;
      case "organizer-eval":
        return <OrganizerEvaluationScreen />;
      // Director de club
      case "director":
        return <DirectorDashboardScreen />;
      case "director-club":
        return <DirectorClubScreen />;
      case "director-manage":
        return <DirectorManagementScreen />;
    }
  };

  const isFocus = screen === "scanner";

  return (
    <RoleBasedLayout hideNav={isFocus || screen === "chat"} hideTopBar={isFocus}>
      <ProtectedRoute screen={screen}>
        <CamporeeGate screen={screen}>{renderScreen(screen)}</CamporeeGate>
      </ProtectedRoute>
    </RoleBasedLayout>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <PermissionProvider>
          <ScreenRouter />
        </PermissionProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
