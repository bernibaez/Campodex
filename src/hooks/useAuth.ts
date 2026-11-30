import { useAppState } from "../state/AppState";

export function useAuth() {
  const {
    hydrated,
    isAuthenticated,
    user,
    role,
    setRole,
    loginDemo,
    completeAuth,
    logout,
  } = useAppState();

  return {
    hydrated,
    isAuthenticated,
    user,
    role,
    /** Exclusivo para pruebas en el prototipo */
    switchDemoRole: setRole,
    loginDemo,
    completeAuth,
    logout,
  };
}
