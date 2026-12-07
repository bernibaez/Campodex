"""Genera supabase/seed.sql a partir de data/catalog.json y legal/*.md.

Uso (desde la carpeta del proyecto):
    python supabase/build_seed.py

Fuentes del catálogo (consultadas el 30/11/2026):
  ACD    https://adventistas.do/zona1/ … /zona10/
  ADOSE  https://adventistassureste.org/iglesias (16 páginas)
  ADN    https://adventistasnorte.org.do/zona1/ … /zona5/
  ADNE   https://adventistasnordeste.do/zona-1/ … /zona-6/
Camporees: src/data/camporees.json (cada uno con su fuente en source_url).
"""
import json
from pathlib import Path

HERE = Path(__file__).parent
TERMS_VERSION = "1.0"
PART_BYTES = 215_000  # tamaño aproximado de cada parte de especialidades

ASSOCIATIONS = [
    dict(id="acd", code="ACD", name="Asociación Central Dominicana",
         territory="Distrito Nacional (parte), Santo Domingo Oeste, Los Alcarrizos, Pedro Brand, San Cristóbal, Haina y Villa Altagracia",
         headquarters="Juan Sánchez Ramírez No. 40, Gazcue, Santo Domingo",
         website="https://adventistas.do", instagram_url="https://www.instagram.com/jovenesacd/",
         camporee_notes="Realiza su camporee de Conquistadores cada verano (ej. «Conquistando el santuario»). Participó en el Camporee Nacional «Nehemías: Tiempo de Reforma», 15–20 de abril de 2025, Najayo, San Cristóbal."),
    dict(id="adose", code="ADOSE", name="Asociación Dominicana del Sureste",
         territory="Santo Domingo Este, Santo Domingo Norte, Distrito Nacional (parte), Boca Chica, La Caleta, Monte Plata, Bayaguana y Yamasá",
         headquarters="Calle Jesús de Galíndez No. 54, Ensanche Ozama, Santo Domingo Este",
         website="https://adventistassureste.org", instagram_url="https://www.instagram.com/jovenessureste/",
         camporee_notes="Camporee de Guías Mayores «Blindados 2026». Participó en el Camporee Nacional 2025."),
    dict(id="adn", code="ADN", name="Asociación Dominicana del Norte",
         territory="Santiago, Puerto Plata, Espaillat (Moca), Valverde (Mao), Montecristi, Dajabón y Santiago Rodríguez",
         headquarters="Av. Juan Pablo Duarte No. 178, esq. México, Santiago de los Caballeros",
         website="https://adventistasnorte.org.do",
         camporee_notes="Participó en el Camporee Nacional 2025. No se encontró un camporee propio publicado en su web."),
    dict(id="adne", code="ADNE", name="Asociación Dominicana del Nordeste",
         territory="Duarte (San Francisco de Macorís), Hermanas Mirabal, Monseñor Nouel (Bonao), Sánchez Ramírez (Cotuí), María Trinidad Sánchez (Nagua), Samaná y La Vega (Constanza, Jarabacoa)",
         headquarters="Av. Libertad #2, San Francisco de Macorís",
         website="https://adventistasnordeste.do", instagram_url="https://www.instagram.com/jovenesadoneoficial/",
         camporee_notes="Camporee de Aventureros «Héroes de la Biblia» (junio 2024). Tiene clubes de Aventureros, Conquistadores y Guías Mayores. Participó en el Camporee Nacional 2025."),
    dict(id="ade", code="ADE", name="Asociación Dominicana del Este",
         territory="Región este del país (sede en San Pedro de Macorís)",
         headquarters="San Pedro de Macorís", website=None, instagram_url="https://www.instagram.com/jovenesade/",
         camporee_notes="Participó en el Camporee Nacional 2025. Zonas y distritos pendientes de cargar."),
    dict(id="mds", code="MDS", name="Misión Dominicana del Sur",
         territory="Región sur del país (sede en Azua)",
         headquarters="Azua", website=None,
         camporee_notes="Participó en el Camporee Nacional 2025. Zonas y distritos pendientes de cargar."),
]


def q(v):
    if isinstance(v, (list, dict)):
        return q(json.dumps(v, ensure_ascii=False)) + "::jsonb"
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, int):
        return str(v)
    return "'" + str(v).replace("'", "''") + "'"


def insert(table, cols, rows, conflict="id"):
    if not rows:
        return ""
    out = [f"insert into public.{table} ({', '.join(cols)}) values"]
    vals = [" (" + ", ".join(q(r[c]) for c in cols) + ")" for r in rows]
    out.append(",\n".join(vals))
    updates = ", ".join(f"{c} = excluded.{c}" for c in cols if c != conflict)
    out.append(f"on conflict ({conflict}) do update set {updates};\n")
    return "\n".join(out)


def main():
    catalog = json.loads((HERE / "data" / "catalog.json").read_text(encoding="utf-8"))
    assocs, zones, districts, churches = [], [], [], []
    for i, a in enumerate(ASSOCIATIONS):
        assocs.append({"instagram_url": None, **a, "has_catalog": a["id"] in catalog, "sort": i})
        for zi, z in enumerate(catalog.get(a["id"], []), start=1):
            zid = f"{a['id']}-z{zi}"
            zones.append(dict(id=zid, association_id=a["id"], name=z["name"], sort=zi))
            for di, d in enumerate(z["districts"], start=1):
                did = f"{zid}-d{di}"
                districts.append(dict(id=did, zone_id=zid, name=d["name"],
                                      is_advanced=d["advanced"], sort=di))
                for ci, (cname, kind) in enumerate(d["churches"], start=1):
                    churches.append(dict(id=f"{did}-c{ci}", district_id=did, zone_id=zid,
                                         association_id=a["id"], name=cname, kind=kind, sort=ci))

    legal = []
    for slug, title in (("terminos", "Términos y Condiciones"), ("privacidad", "Política de Privacidad")):
        legal.append(dict(slug=slug, title=title, version=TERMS_VERSION,
                          content=(HERE / "legal" / f"{slug}.md").read_text(encoding="utf-8").strip()))

    camporees = json.loads((HERE.parent / "src" / "data" / "camporees.json").read_text(encoding="utf-8"))
    camp_cols = ["id", "association_id", "title", "theme", "club_type", "scope", "start_date", "end_date",
                 "date_precision", "venue", "city", "campers", "campers_note", "clubs", "baptisms",
                 "highlights", "album_url", "album_kind", "source_url", "source_name", "cover_url", "gallery"]
    songs = json.loads((HERE.parent / "src" / "data" / "camporeeSongs.json").read_text(encoding="utf-8"))
    song_cols = ["id", "camporee_id", "kind", "zone_label", "association_id", "title", "artists",
                 "youtube_id", "channel", "duration", "sort"]
    honors = json.loads((HERE.parent / "src" / "data" / "honors.json").read_text(encoding="utf-8"))
    # Requisitos oficiales (solo en la base de datos; la app lleva la descripción corta).
    honor_reqs = json.loads((HERE / "data" / "honorRequirements.json").read_text(encoding="utf-8"))
    for h in honors:
        h["requirements"] = honor_reqs.get(h["id"], [])
    honor_cols = ["id", "code", "name", "category", "level", "english", "origin", "description", "requirements", "sort"]
    masters = json.loads((HERE.parent / "src" / "data" / "honorMasters.json").read_text(encoding="utf-8"))
    master_cols = ["id", "name", "english", "category", "required_count", "rule", "mandatory", "groups", "sort"]

    parts = [
        "-- Generado por supabase/build_seed.py — no editar a mano.",
        "-- Ejecutar DESPUÉS de schema.sql. Es seguro volver a ejecutarlo.",
        "begin;",
        insert("associations", ["id", "code", "name", "territory", "headquarters", "website",
                                "camporee_notes", "instagram_url", "has_catalog", "sort"], assocs),
        insert("zones", ["id", "association_id", "name", "sort"], zones),
        insert("districts", ["id", "zone_id", "name", "is_advanced", "sort"], districts),
        insert("churches", ["id", "district_id", "zone_id", "association_id", "name", "kind", "sort"], churches),
        insert("camporees", camp_cols, camporees),
        insert("camporee_songs", song_cols, songs),
        insert("honor_masters", master_cols, masters),
        insert("legal_documents", ["slug", "title", "version", "content"], legal, conflict="slug"),
        "commit;",
    ]
    seed = "\n".join(parts)
    (HERE / "seed.sql").write_text(seed, encoding="utf-8")

    # Las especialidades (con sus requisitos) pesan ~1 MB: el SQL Editor de Supabase
    # rechaza consultas tan grandes, así que van en partes pequeñas aparte.
    honor_dir = HERE / "especialidades"
    honor_dir.mkdir(exist_ok=True)
    for old in honor_dir.glob("parte-*.sql"):
        old.unlink()
    chunks, cur, size = [], [], 0
    for h in honors:
        row = len(json.dumps(h, ensure_ascii=False).encode("utf-8"))
        if cur and size + row > PART_BYTES:
            chunks.append(cur)
            cur, size = [], 0
        cur.append(h)
        size += row
    if cur:
        chunks.append(cur)
    for i, chunk in enumerate(chunks, start=1):
        (honor_dir / f"parte-{i}.sql").write_text(
            f"-- CampoDex · ESPECIALIDADES JA, parte {i} de {len(chunks)}.\n"
            "-- Generado por supabase/build_seed.py — no editar a mano.\n"
            "-- Ejecutar DESPUÉS de setup.sql. Se puede repetir sin problema.\n"
            "begin;\n" + insert("honors", honor_cols, chunk) + "commit;\n",
            encoding="utf-8",
        )

    # Un solo archivo para instalar todo de una vez en Supabase → SQL Editor.
    schema = (HERE / "schema.sql").read_text(encoding="utf-8")
    schema += "\n\n" + (HERE / "schema_operacion.sql").read_text(encoding="utf-8")
    schema += "\n\n" + (HERE / "schema_roles.sql").read_text(encoding="utf-8")
    schema += "\n\n" + (HERE / "schema_social.sql").read_text(encoding="utf-8")
    schema += "\n\n" + (HERE / "schema_camporee_misiones.sql").read_text(encoding="utf-8")
    schema += "\n\n" + (HERE / "schema_clases.sql").read_text(encoding="utf-8")
    schema += "\n\n" + (HERE / "schema_membresia.sql").read_text(encoding="utf-8")
    schema += "\n\n" + (HERE / "schema_inscritos.sql").read_text(encoding="utf-8")
    (HERE / "setup.sql").write_text(
        "-- CampoDex · INSTALACIÓN COMPLETA (esquema + datos).\n"
        "-- Generado por supabase/build_seed.py — no editar a mano.\n"
        "-- Pega TODO este archivo en Supabase → SQL Editor → Run.\n"
        "-- Después ejecuta, una por una, supabase/especialidades/parte-1.sql, parte-2.sql…\n"
        "-- Se puede ejecutar varias veces: actualiza sin borrar cuentas.\n\n"
        + schema + "\n\n" + seed + "\n",
        encoding="utf-8",
    )

    # Copia de los documentos legales dentro de la app (se ven aunque no haya conexión).
    (HERE.parent / "src" / "data" / "legalDocuments.json").write_text(
        json.dumps(legal, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"seed.sql: {len(assocs)} asociaciones, {len(zones)} zonas, "
          f"{len(districts)} distritos, {len(churches)} iglesias, {len(camporees)} camporees, "
          f"{len(songs)} canciones, {len(honors)} especialidades, {len(masters)} maestrías, "
          f"{len(legal)} documentos")
    print(f"especialidades: {len(honors)} en {len(chunks)} partes (supabase/especialidades/parte-N.sql)")
    for f in [HERE / "setup.sql", *sorted(honor_dir.glob("parte-*.sql"))]:
        print(f"  {f.name}: {f.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
