// Un solo cliente de Supabase para toda la app: se reexporta el de ./supabase
// (lee EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY del archivo .env).
export { isSupabaseConfigured, supabase } from "./supabase";
