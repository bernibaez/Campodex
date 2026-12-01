# 6. Datos y fuentes

## Catálogo: asociaciones → zonas → distritos → iglesias
Archivo: `supabase/data/catalog.json`. Datos tomados de las webs oficiales el 30/11/2026:

| Asociación | Fuente | Zonas | Distritos | Iglesias |
|---|---|---|---|---|
| ACD | adventistas.do/zona1 … zona10 | 10 | 65 | 314 |
| ADOSE | adventistassureste.org/iglesias (16 páginas) | 9 | 64 | 378 |
| ADN | adventistasnorte.org.do/zona1 … zona5 | 5 | 35 | 279 |
| Nordeste | adventistasnordeste.do/zona-1 … zona-6 | 6 | 31 | 209 |
| ADE / Sur | No publican sus zonas | — | — | — |

Notas:
- En la web de la ACD, el distrito "Buenas Nuevas" (Zona I) repite las iglesias de "El Pueblecito". Se cargaron una sola vez.
- **Clubes:** ninguna asociación publica la lista de sus clubes, así que los van agregando los usuarios al registrarse. Para cargar una lista oficial, insértala en la tabla `clubs` con `verified = true`.

## Camporees
Archivo: `src/data/camporees.json`. Cada camporee tiene:
- `association_id`: `null` si es nacional o interamericano.
- `date_precision`: `day`, `month` o `year`. Si solo se conoce el año y ese año no ha terminado, la app lo muestra como "fecha por confirmar".
- `cover_url`: la portada.
- `gallery`: las fotos.
- `album_url` / `album_kind`: el álbum oficial; `event` si es del evento, `general` si es la galería de la asociación.
- `source_url`: la noticia de donde salieron los datos.

Fuentes usadas: Diario Libre, El Nuevo Diario, Hoy, División Interamericana, adventistassureste.org, adventistasnordeste.do, adventistasnorte.org.do y los álbumes de Flickr de cada asociación. Los camporees que solo tienen el año (por ejemplo, "La Última Conquista" 2026) salieron de los videos oficiales de sus canciones en YouTube.

**Fotos:** se muestran desde su web de origen (no se copian a la app) y se acredita la fuente ("Fotos: Diario Libre"). Instagram no permite mostrar sus fotos fuera de su app, así que cada camporee enlaza al Instagram oficial: @jovenesacd, @jovenessureste, @jovenesade y @jovenesadoneoficial.

## Canciones
Archivo: `src/data/camporeeSongs.json`. Cada canción tiene:
- `kind`: `oficial`, `asociacion` (en los camporees nacionales), `zona` u `otra`.
- `zone_label`: p. ej. "Zona 6 Imperial".
- `youtube_id`, `artists`, `channel` y `duration`.

No se guardan letras. La app abre el video en YouTube.

## Cómo agregar o corregir datos
1. Edita el archivo JSON correspondiente (o `supabase/legal/*.md` para los textos legales).
2. Ejecuta:
   ```powershell
   npm run db:build
   ```
   Esto regenera `supabase/setup.sql` y la copia local de los textos legales.
3. Pega `supabase/setup.sql` en Supabase → SQL Editor → **Run**. Actualiza sin borrar cuentas.
4. Haz commit de los cambios para que la copia de la app también se actualice.

Ejemplo, un camporee nuevo en `camporees.json`:
```json
{
  "id": "adose-2027-cq",
  "association_id": "adose",
  "title": "Camporee de Conquistadores ADOSE 2027",
  "theme": "Tema del camporee",
  "club_type": "Conquistadores",
  "scope": "Asociación",
  "start_date": "2027-08-05",
  "end_date": "2027-08-08",
  "date_precision": "day",
  "venue": "Campamento Brisas del Mar",
  "city": "Najayo, San Cristóbal",
  "campers": null, "campers_note": null, "clubs": null, "baptisms": null,
  "highlights": null, "album_url": null, "album_kind": null,
  "source_url": "https://…", "source_name": "Adventistas del Sureste",
  "cover_url": null, "gallery": []
}
```
Si la fecha de inicio es futura, aparecerá automáticamente como **próximo camporee**, con cuenta regresiva, para los usuarios de esa asociación.
