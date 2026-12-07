# Membresía del club y estado del QR

## El recorrido

1. **El organizador crea el club con su director.** En *Gestión › Clubes y directores* elige asociación y zona, y llena el formulario:
   - **Nombre del club** y tipo (Conquistadores, Aventureros, Guías Mayores).
   - **Iglesia madre**: la iglesia de la zona de donde proviene el club.
   - **Director**, de dos formas:
     - *Cuenta nueva*: nombre, correo y una **contraseña temporal** (mínimo 8 caracteres con letras y números; el botón *Generar* crea una). La app crea la cuenta sin cerrar la sesión del organizador.
     - *Ya tiene cuenta*: su código (GM-2026-…) o su correo.
   - El director queda a cargo del club en ese mismo paso (`create_club_with_director`).
   - El organizador le comparte el correo y la contraseña temporal.
   - Si Supabase exige confirmar el correo (*Authentication › Sign In / Providers › Confirm email*), el director recibe un enlace y debe confirmarlo antes de entrar.
1. **Primer ingreso del director.** Con la contraseña temporal, la app no lo deja pasar hasta que:
   - cree una contraseña suya (mínimo 8 caracteres, con letras y números),
   - escriba su fecha de nacimiento (la cuenta se creó sin ella),
   - acepte los Términos y la Política de Privacidad.
   - La base de datos guarda la marca `profiles.must_change_password`. Solo se puede poner en una cuenta recién creada y sin club, y solo se quita con `finish_temp_account()`.
2. **El acampante se registra.** Elige su club, su clase y sube la evidencia: foto de la tarjeta firmada o del certificado de la clase anterior.
   - Su membresía queda **pendiente**.
3. **El director revisa.** En su Inicio aparece *Solicitudes de ingreso*, con el número de personas por revisar.
   - Ve a cada persona y la foto de su evidencia.
   - **Aprobar**: la persona pasa a miembro activo y su clase queda aprobada.
   - **Rechazar**: puede escribir un motivo, que la persona ve en su credencial.
4. **El QR se libera.** Queda activo solo con club, membresía activa y clase aprobada.
   - En la pestaña *Miembros*, el director puede marcar a alguien como **inactivo** o reactivarlo.

## Estados del QR (`credential_status`)

| Estado | Cuándo |
|---|---|
| ACTIVO | Tiene club, membresía activa y clase aprobada (o Amigo, que no requiere evidencia) |
| PENDIENTE | Espera al director: solicitud de ingreso o evidencia por revisar o por subir |
| SIN CLUB | No pertenece a ningún club |
| INACTIVO | El director lo marcó inactivo o la cuenta está suspendida |
| RECHAZADO | El director rechazó la solicitud |

- Los organizadores y los directores siempre tienen el QR activo.
- Si el QR no está activo, la credencial lo muestra atenuado y explica qué falta.
  - Si falta la evidencia, hay un botón para ir a *Mi tarjeta de clase*.
- En la **puerta del camporee**, la base de datos rechaza la entrada a quien no tenga el QR activo. La salida siempre se permite.

## Reglas que cuida la base de datos (`supabase/schema_membresia.sql`)

- Nadie puede activarse a sí mismo: `membership_status` no se puede escribir desde la app.
- Si alguien cambia de club por su cuenta, su membresía vuelve a pendiente.
  - Si era director, deja de serlo.
- Si el director o el organizador asignan a alguien a un club (`set_member_club`), la persona queda activa directamente.
- Cuando se ejecuta `setup.sql` por primera vez con este módulo, quien ya tenía club queda **activo**, para no bloquear a nadie.
- Si alguien cambia de clase o sube evidencia nueva, el director la vuelve a ver en *Solicitudes*.

**Para activarlo:** vuelve a ejecutar `supabase/setup.sql` en el SQL Editor de Supabase.

## Modo demo

- El director demo ve dos solicitudes y dos miembros de ejemplo.
  - Se reinician con «Demo: reiniciar solicitudes de ejemplo».
- En la credencial del acampante demo se pueden simular los estados.
