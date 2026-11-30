# 1. Qué es CampoDex

CampoDex reúne en una sola app todo lo que un acampante necesita antes, durante y después de un camporee: su credencial, la agenda, el mapa, las especialidades, la comunidad y el historial de camporees de su asociación.

## Para quién
- **Participantes:** Aventureros (4–9 años), Conquistadores (10–15) y Guías Mayores (16+).
- **Líderes de club:** directores, consejeros, instructores, secretarios.
- **Organizadores:** el equipo que pasa asistencia, publica avisos y evalúa clubes. El rol de organizador lo asigna un administrador.

## Qué hace hoy (versión 1.0)

| Área | Funciones | Datos |
|---|---|---|
| **Cuenta** | Registro con nombre, correo, contraseña y fecha de nacimiento; asociación → zona → club; consentimiento del tutor para menores; inicio de sesión; recuperar contraseña con código; cambiar contraseña; eliminar cuenta | **Base de datos real** (Supabase) |
| **Clubes** | Lista de clubes filtrada por zona; agregar un club que no aparece | **Base de datos real** |
| **Camporees** | Camporee en curso, próximo o último en el inicio; historial de la asociación y los nacionales; ficha con fechas, lugar, acampantes, bautismos, portada, galería de fotos y canciones (oficiales, de asociación y de zona) | **Base de datos real**, con copia sin conexión |
| **Legal** | Términos y Condiciones, Política de Privacidad, Acerca de | **Base de datos real**, con copia sin conexión |
| Credencial QR, agenda, mapa, especialidades, pasaporte, ranking, comunidad, comida, objetos perdidos, devocional, certificados, panel del organizador | Funcionan, pero con **datos de ejemplo** guardados en el teléfono | Demo |

> **Próximos pasos sugeridos:** pasar a la base de datos la agenda, la asistencia (escáner real con cámara), las especialidades y la comunidad, para que lo que haga un organizador lo vean todos los usuarios.

## Cuenta demostrativa
En la pantalla de inicio de sesión, **"Entrar con la cuenta demostrativa"** abre la app como *Daniel Martínez* (club Leones de Judá, ACD). Sirve para enseñar la app sin registrarse. Sus datos no se guardan en la base de datos.

## Asociaciones incluidas
Unión Dominicana:
- Asociación Central Dominicana (ACD)
- Asociación Dominicana del Sureste (ADOSE)
- Asociación Dominicana del Norte (ADN)
- Asociación Dominicana del Nordeste
- Asociación Dominicana del Este (ADE)
- Misión Dominicana del Sur

Las cuatro primeras tienen sus zonas, distritos e iglesias cargados. Las del Este y el Sur todavía no.
