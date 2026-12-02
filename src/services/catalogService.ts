import { requireSupabase } from "./supabase";
import type {
  ClubType,
  DbAssociation,
  DbChurch,
  DbClub,
  DbZone,
  LegalDocument,
} from "../types";

export interface AssociationContact {
  id: string;
  name: string;
  role_label: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
}

/** Lecturas del catálogo (asociaciones → zonas → clubes) y documentos legales. */
export const catalogService = {
  async associations(): Promise<DbAssociation[]> {
    const { data, error } = await requireSupabase()
      .from("associations")
      .select("id, code, name, territory, camporee_notes, has_catalog, website, instagram_url")
      .order("sort");
    if (error) throw error;
    return data ?? [];
  },

  async zones(associationId: string): Promise<DbZone[]> {
    const { data, error } = await requireSupabase()
      .from("zones")
      .select("id, association_id, name")
      .eq("association_id", associationId)
      .order("sort");
    if (error) throw error;
    return data ?? [];
  },

  /** Clubes de una zona (o de la asociación, si aún no tiene zonas). */
  async clubs(associationId: string, zoneId: string | null): Promise<DbClub[]> {
    let query = requireSupabase()
      .from("clubs")
      .select("id, name, club_type, verified, zone_id, church:churches(id, name)")
      .eq("association_id", associationId)
      .order("name");
    query = zoneId ? query.eq("zone_id", zoneId) : query.is("zone_id", null);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as unknown as DbClub[];
  },

  async churches(zoneId: string): Promise<DbChurch[]> {
    const { data, error } = await requireSupabase()
      .from("churches")
      .select("id, name, zone_id, district:districts(name, is_advanced)")
      .eq("zone_id", zoneId)
      .order("name");
    if (error) throw error;
    return (data ?? []) as unknown as DbChurch[];
  },

  /** Busca o crea el club y devuelve su id. */
  async registerClub(input: {
    associationId: string;
    zoneId: string | null;
    name: string;
    clubType: ClubType;
    churchId: string | null;
  }): Promise<string> {
    const { data, error } = await requireSupabase().rpc("register_club", {
      p_association_id: input.associationId,
      p_zone_id: input.zoneId,
      p_name: input.name,
      p_club_type: input.clubType,
      p_church_id: input.churchId,
    });
    if (error) throw error;
    return data as string;
  },

  /** Personas a contactar para dar de alta un club nuevo en una asociación. */
  async contacts(associationId: string): Promise<AssociationContact[]> {
    const { data, error } = await requireSupabase()
      .from("association_contacts")
      .select("id, name, role_label, phone, whatsapp, email")
      .eq("association_id", associationId)
      .order("sort");
    if (error) return []; // tabla aún no instalada: se muestran solo web e Instagram
    return data ?? [];
  },

  async legalDocument(slug: "terminos" | "privacidad"): Promise<LegalDocument | null> {
    const { data, error } = await requireSupabase()
      .from("legal_documents")
      .select("slug, title, version, content, updated_at")
      .eq("slug", slug)
      .maybeSingle();
    if (error) throw error;
    return data;
  },
};
