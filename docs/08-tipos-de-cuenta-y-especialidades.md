# 8. Tipos de cuenta y especialidades

## Los tres tipos de cuenta

| | Acampante (`camper`) | Director de club (`club_director`) | Organizador (`organizer`) |
|---|---|---|---|
| **Quién es** | Integrante de un club: Aventurero, Conquistador o Guía Mayor | Quien administra **un** club. Cada club tiene **un solo** director | Equipo organizador del camporee y de la asociación |
| **Cómo se obtiene** | Al registrarse en la app | Se registra con su club y un organizador lo nombra director desde **Gestión → Clubes y directores** | La asigna el administrador del sistema (SQL Editor) a quien designe la asociación |
| **Administración** | Cerrada: no ve opciones de administración | Su club: miembros, asistencia, reuniones, parcela, menú, inventario, presupuesto, inscripción al camporee | Todo el camporee: clubes, directores, agenda, mapa, talleres, evaluaciones, inscripciones, emergencias, auditoría |
| **Publicar** | No | Solo información **de su club y para su club** | Alertas e información **oficial** para todos |
| **Clubes** | No puede crear clubes | No puede crear clubes | **Crea clubes** (quedan verificados) y asigna miembros |
| **Especialidades** | Las consulta con su evidencia; **no puede marcarlas** | Aprueba las de los miembros de su club leyendo su QR | Aprueba las de cualquiera leyendo su QR |

Reglas que se cumplen siempre, en la app y en la base de datos:
- Nadie cambia su propio rol. El selector de roles del perfil solo existe en la cuenta demostrativa.
- Nadie aprueba sus propias especialidades ni sus requisitos de Guía Mayor.
- Un director nunca ve ni administra datos internos de otro club.
- No puede haber dos directores en el mismo club (índice único en la base de datos).

### "Mi club no aparece"
Al registrarse, si el club no está en la lista, la app **no deja crearlo**, para evitar clubes inventados. En su lugar:
1. Muestra los contactos que publicó el organizador de esa asociación (WhatsApp, teléfono, correo), más la web y el Instagram oficiales.
2. Permite **crear la cuenta sin club**.
3. Cuando el organizador da de alta el club, él o el director asignan a la persona desde **Clubes y directores**.

### Panel "Clubes y directores" (organizador)
Gestión → **Clubes y directores**:
- **Crear un club nuevo:** asociación, zona, nombre, tipo e iglesia sede opcional. Queda verificado.
- **Nombrar o retirar director:** se busca por nombre, correo o código. La persona debe pertenecer al club, y el club no puede tener ya un director.
- **Asignar club** a quien se registró sin club.
- **Contactos para dar de alta clubes:** los que verá quien no encuentra su club.

## Especialidades JA

### Para el acampante
Explorar → **Especialidades**:
- **Catálogo:** todas las especialidades, en **renglones por categoría** que se deslizan de lado. Tiene buscador y filtros **Todas / Obtenidas / Pendientes**. Las obtenidas se ven en color con una marca.
- **Vista por categoría:** al tocar el título de un renglón (o «Ver todas ›») se entra a esa categoría y sus especialidades aparecen como **ventanas una debajo de otra**, cada una con su **insignia**, nivel, nombre en inglés, cuántos requisitos tiene con el primero de ellos, y su estado (Obtenida / Pendiente). La flecha ← vuelve a los renglones.
- **Detalle:** al tocar una especialidad se ve su insignia en grande y la lista numerada de **requisitos oficiales** (columna `honors.requirements`). Sin conexión solo se ve el primer requisito.
- **Insignias:** 785 de las 809 tienen insignia, guardada en `assets/badges/<id>.webp` (128×128) y mapeada en `src/data/honorBadges.ts`. Fuentes: mundoja.org (612), mda.wiki.br (90, sobre todo las de la División Sudamericana como «Creencias fundamentales») y adventsource.org (75, sobre todo de la División Norteamericana). Las versiones «Avanzado» que no tienen insignia propia usan la de su especialidad base. Las 24 restantes (serie «Descubrimiento bíblico», serie «Jesús», «Alabanza y adoración», «Historia de la IASD», «Transformador del mundo», «Snowboard», «Detectar el peligro» y «Arte en bambú») no tienen imagen publicada y muestran un parche con el color de su categoría. Para añadir una: guarda `assets/badges/<id-de-la-especialidad>.webp` y agrega su línea en `honorBadges.ts`.
- **Detalle de una especialidad:** código, nivel y nombre en inglés. Si está obtenida, muestra quién la aprobó, la fecha y la **evidencia**: la firma digital o la foto de la firma del Guía Mayor. Si está pendiente, explica que la aprueba su director u organizador leyendo su QR.
- **Maestrías:** cada maestría con su barra de progreso (por ejemplo 4/7). Al abrirla se ven las especialidades que ya tiene, las obligatorias que faltan y las que puede hacer para completarla.
- **Talleres:** los talleres de especialidades del camporee, con instructor y cupos. El avance del checklist lo marca el instructor, no el acampante.

### Para el director o el organizador: aprobar por QR
Panel → **Especialidades** (director), **Aprobar especialidades por QR** (organizador) o desde el escáner:
1. **QR:** se lee el QR de la credencial del acampante con la cámara, o se escribe su código. Un director solo encuentra a miembros de su club.
2. **Especialidades:** se buscan y se marcan una o varias. Las que ya tiene aparecen bloqueadas.
3. **Firma:** el Guía Mayor firma con el dedo y/o adjunta una foto de la firma en papel. Al menos una de las dos es obligatoria. También se puede añadir una nota.
4. **Aprobar:** queda guardado en `member_honors` con quién aprobó y cuándo. La foto se sube a Supabase Storage.

En la cuenta demo, las aprobaciones se guardan solo en el teléfono.

### Datos
| Archivo / tabla | Qué es |
|---|---|
| `src/data/honors.json` → tabla `honors` | Catálogo de especialidades: código, nombre, categoría, nivel, nombre en inglés, origen y descripción corta |
| `supabase/data/honorRequirements.json` → `honors.requirements` | Requisitos oficiales de cada especialidad (solo en la base de datos, para no pesar en la app) |
| `src/data/honorMasters.json` → `honor_masters` + `honor_master_items` | Maestrías: cuántas especialidades exige cada una y cuáles cuentan u son obligatorias |
| `member_honors` | Especialidades obtenidas: persona, especialidad, aprobador, fecha, firma (`signature_svg`), foto (`evidence_url`), nota |
| `association_contacts` | Contactos por asociación para "Mi club no aparece" |

La firma digital se guarda como texto compacto: `"320x140|M10 20L12 22…|M…"`, es decir, el tamaño del lienzo y un trazo por segmento.
