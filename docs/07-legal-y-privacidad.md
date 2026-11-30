# 7. Legal y privacidad

## Documentos
| Documento | Texto fuente | Dónde se ve en la app |
|---|---|---|
| Términos y Condiciones | `supabase/legal/terminos.md` | Registro (paso de confirmación) · Configuración · Acerca de |
| Política de Privacidad | `supabase/legal/privacidad.md` | Registro · Configuración · Acerca de |
| Acerca de | `src/screens/AboutScreen.tsx` + `src/config/appInfo.ts` | Configuración → Acerca de |

Los textos se guardan en la tabla `legal_documents` y también dentro de la app, así que se pueden leer sin conexión.

## Qué cubren
- **Leyes de República Dominicana:** Ley 172-13 (protección de datos personales) y Ley 136-03 (Código del menor).
- **Menores de 18 años:** registro con consentimiento del padre, madre o tutor. Se guarda en `profiles.guardian_consent`. No hay mensajería privada entre adultos y menores.
- **Aceptación:** se guardan la versión aceptada y la fecha (`terms_version`, `terms_accepted_at`).
- **Derecho de eliminación:** el usuario borra su cuenta desde la app, sin pedirlo a nadie.
- **Aviso de independencia:** CampoDex no es un canal oficial de la Iglesia, la Unión ni las asociaciones. Antes de presentarla como oficial, hace falta su autorización.

## Pendientes antes de publicar en las tiendas
1. **Revisión por un abogado** de los Términos y de la Privacidad. Son un borrador redactado para esta versión.
2. **Correo de contacto:** completa `contactEmail` en `src/config/appInfo.ts`. La Privacidad y los Términos remiten a "Acerca de → Contacto".
3. **Responsable del tratamiento:** indica en la Política de Privacidad quién es el responsable de los datos (persona o entidad) y su domicilio.
4. **Google Play y App Store** exigen:
   - Una **URL pública** de la Política de Privacidad. Puedes publicar `privacidad.md` como página web.
   - El formulario de **seguridad de los datos** (Play) o las **etiquetas de privacidad** (App Store). Los datos que se recogen son: nombre, correo, fecha de nacimiento y organización. No se recogen datos de ubicación, pagos ni publicidad.
   - Si la app la usan **niños**, cumplir la política de familias de Google Play (*Families*) y las normas para menores de Apple.
   - La **eliminación de cuenta** desde la app. Ya está hecha.
5. **SMTP propio** para los correos (ver docs/04), para que los correos lleguen desde un remitente reconocible.

## Cambiar un documento legal
1. Edita `supabase/legal/terminos.md` o `privacidad.md` y actualiza la fecha de la primera línea.
2. Si el cambio es importante, sube la versión: `TERMS_VERSION` en `supabase/build_seed.py` y en `src/services/authService.ts`.
3. Ejecuta `npm run db:build` y pega `supabase/setup.sql` en el SQL Editor.
