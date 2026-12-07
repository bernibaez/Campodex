/**
 * Clases progresivas de Conquistadores (División Interamericana).
 *
 * Los requisitos están resumidos con nuestras palabras a partir de la tarjeta
 * de cada clase (sección básica). La tarjeta oficial firmada por el instructor
 * sigue siendo la referencia; aquí solo se lleva el control de lo que vas
 * completando en el año.
 *
 * Guía Mayor no está aquí: la imparte la asociación/misión, no el club.
 */

export type ClassId = "amigo" | "companero" | "explorador" | "orientador" | "viajero" | "guia";
export type ClassIconKey = "handshake" | "users" | "compass" | "map" | "mountain" | "flag";

export interface ClassSection {
  title: string;
  items: string[];
}

export interface PathfinderClass {
  id: ClassId;
  name: string;
  /** Color que representa la clase (pañoleta/insignia). */
  color: string;
  /** Texto legible sobre el color. */
  ink: string;
  /** Tono suave para fondos. */
  soft: string;
  icon: ClassIconKey;
  age: string;
  sections: ClassSection[];
}

export const PATHFINDER_CLASSES: PathfinderClass[] = [
  {
    id: "amigo",
    name: "Amigo",
    color: "#1F5FBF",
    ink: "#FFFFFF",
    soft: "#E3ECFA",
    icon: "handshake",
    age: "10 años",
    sections: [
      {
        title: "Requisitos generales",
        items: [
          "Tener al menos 10 años.",
          "Ser miembro activo de un Club de Conquistadores.",
          "Saber de memoria y explicar el Voto y la Ley del Conquistador.",
          "Leer el libro «El sendero de la felicidad».",
          "Tener el certificado vigente del Club de Libros.",
        ],
      },
      {
        title: "Investigación bíblica",
        items: [
          "Memorizar los libros del Antiguo Testamento, sus cinco divisiones, y saber ubicarlos.",
          "Tener el certificado vigente de Gemas Bíblicas.",
          "Memorizar y explicar el Salmo 23 o el Salmo 46.",
          "Escoger un personaje (José, Jonás, Ester o Rut) y comentar su historia en grupo.",
        ],
      },
      {
        title: "Sirviendo a otros",
        items: [
          "Dedicar al menos dos horas a hacer amistad con alguien que lo necesite.",
          "Mostrar que eres buen ciudadano en el hogar y en la escuela.",
        ],
      },
      {
        title: "Historia denominacional",
        items: ["Conversar sobre el período entre la ascensión de Cristo y 1844."],
      },
      {
        title: "Salud y bienestar físico",
        items: [
          "Estudiar la temperancia en Daniel 1, memorizar Daniel 1:8 y firmar el voto.",
          "Aprender sobre una dieta sana y hacer un cuadro de los grupos de alimentos.",
          "Completar la especialidad de Natación I.",
          "Caminar 3 km en una hora.",
        ],
      },
      {
        title: "Estudio de la naturaleza",
        items: [
          "Hacer una caminata observando la naturaleza relacionada con pasajes bíblicos.",
          "Completar una especialidad: Gatos, Perros, Mamíferos, Semillas o Aves.",
          "Identificar cinco flores silvestres y cinco insectos de tu zona.",
        ],
      },
      {
        title: "Campamento y supervivencia",
        items: [
          "Saber cómo se hace y cuida una cuerda, y usar los nudos de la clase.",
          "Pasar una noche en un campamento.",
          "Aprobar el examen de medidas generales de seguridad.",
          "Armar y desarmar una carpa y preparar una cama de campaña.",
          "Conocer diez reglas para caminatas y qué hacer si te pierdes.",
          "Aprender señales de rastreo, diseñar un rastro de 2 km y seguir uno.",
          "Completar una especialidad de Artes y Habilidades Manuales.",
        ],
      },
    ],
  },
  {
    id: "companero",
    name: "Compañero",
    color: "#C62828",
    ink: "#FFFFFF",
    soft: "#FBE4E4",
    icon: "users",
    age: "11 años",
    sections: [
      {
        title: "Requisitos generales",
        items: [
          "Tener 11 años o estar en sexto grado.",
          "Ser miembro activo del Club de Conquistadores.",
          "Repasar el significado del Voto del Conquistador e ilustrarlo.",
          "Leer «El sendero de la felicidad» si aún no lo has leído.",
          "Tener el certificado del Club de Libros y resumir libros de cuatro categorías.",
        ],
      },
      {
        title: "Investigación bíblica",
        items: [
          "Memorizar los libros del Nuevo Testamento, sus cuatro divisiones, y saber ubicarlos.",
          "Tener el certificado vigente de Gemas Bíblicas.",
          "Estudiar con tu consejero una parábola, un milagro o un sermón de Jesús.",
          "Leer Mateo y Marcos y memorizar dos de los textos indicados.",
        ],
      },
      {
        title: "Sirviendo a otros",
        items: [
          "Dedicar dos horas a ser un buen compañero de alguien necesitado.",
          "Dedicar al menos una hora a un proyecto para la comunidad o la iglesia.",
        ],
      },
      {
        title: "Historia denominacional",
        items: ["Ver «El clamor de media noche» y comentar los sucesos y personajes del adventismo."],
      },
      {
        title: "Salud y aptitud física",
        items: [
          "Memorizar y explicar 1 Corintios 9:24-27.",
          "Conversar con tu consejero sobre la salud y un plan de ejercicio regular.",
          "Aprender los daños del tabaco y escribir un voto de abstención.",
          "Completar la especialidad de Natación II.",
        ],
      },
      {
        title: "Estudio de la naturaleza",
        items: [
          "Identificar y describir siete aves y siete árboles.",
          "Completar una especialidad de naturaleza de la lista de la clase.",
          "Participar en una caminata de una hora por el campo.",
        ],
      },
      {
        title: "Campamento y supervivencia",
        items: [
          "Encontrar los 8 puntos cardinales sin brújula.",
          "Pasar dos noches en un campamento.",
          "Repasar los nudos de Amigo y hacer los nudos y cuatro amarras de Compañero.",
          "Aprobar el examen de Primeros Auxilios de Compañero.",
        ],
      },
    ],
  },
  {
    id: "explorador",
    name: "Explorador",
    color: "#2E7D32",
    ink: "#FFFFFF",
    soft: "#E2F2E3",
    icon: "compass",
    age: "12 años",
    sections: [
      {
        title: "Requisitos generales",
        items: [
          "Tener 12 años y estar en séptimo grado (o equivalente).",
          "Ser miembro activo del Club de Conquistadores.",
          "Saber y explicar la Ley del Conquistador mediante una actividad (drama, mesa redonda…).",
          "Leer «El sendero de la felicidad».",
          "Tener el certificado del Club de Libros y resumir un libro en un párrafo.",
        ],
      },
      {
        title: "Investigación bíblica",
        items: [
          "Aprender a usar una concordancia bíblica.",
          "Tener el certificado de Gemas Bíblicas.",
          "Leer Lucas y Juan y comentar en grupo tres de los temas indicados.",
          "Escoger un relato de Jesús y compartir cómo Él salva.",
          "Memorizar y explicar Proverbios 20:1 y 23:29-32.",
        ],
      },
      {
        title: "Sirviendo a otros",
        items: [
          "Conocer los servicios comunitarios de tu zona y ayudar en al menos uno.",
          "Participar en tres programas de la iglesia.",
        ],
      },
      {
        title: "Historia denominacional",
        items: ["Estudiar «Dilo al mundo» (de 1844 a la salida de J. N. Andrews) y comentarlo en grupo."],
      },
      {
        title: "Salud y bienestar físico",
        items: [
          "Comentar en grupo los efectos del alcohol y firmar un voto de abstinencia.",
          "Caminar 8 km y escribir un breve informe de la caminata.",
        ],
      },
      {
        title: "Estudio de la naturaleza",
        items: [
          "Identificar 3 planetas, 5 estrellas y 5 constelaciones.",
          "Completar una especialidad: Anfibios, Aves, Flores, Cosmografía o Climatología.",
        ],
      },
      {
        title: "Campamento y supervivencia",
        items: [
          "Acampar dos noches y repasar qué hace bueno un lugar de campamento.",
          "Planear y cocinar dos comidas en ese campamento.",
          "Aprobar el examen de Primeros Auxilios de Explorador.",
          "Completar una especialidad nueva de Recreación o Trabajos Manuales.",
          "Explicar qué es un mapa topográfico e identificar al menos 20 símbolos.",
        ],
      },
    ],
  },
  {
    id: "orientador",
    name: "Orientador",
    color: "#6B7480",
    ink: "#FFFFFF",
    soft: "#ECEEF1",
    icon: "map",
    age: "13 años",
    sections: [
      {
        title: "Requisitos generales",
        items: [
          "Tener 13 años y estar en octavo grado (o equivalente).",
          "Ser miembro activo del Club de Conquistadores.",
          "Saber de memoria y explicar el Blanco y el Lema de los J.A.",
          "Leer los libros del Club de Libros para jóvenes.",
        ],
      },
      {
        title: "Investigación bíblica",
        items: [
          "Comentar en grupo qué es ser cristiano y qué te motiva a ser discípulo.",
          "Participar en un proyecto de «Marcar la Biblia» sobre la inspiración.",
          "Ver un programa sobre la Creación y comentarlo frente a la evolución.",
          "Tener el certificado de Gemas Bíblicas.",
        ],
      },
      {
        title: "Sirviendo a otros",
        items: [
          "Participar en dos actividades misioneras con tu consejero.",
          "Comentar cómo relacionarte con otros y compartir tu fe.",
        ],
      },
      {
        title: "La vida en la iglesia",
        items: [
          "Asistir a una junta de negocios de la iglesia y hacer un breve informe.",
          "Planear con tu grupo una actividad social cada trimestre.",
          "Inscribir al menos a tres personas en un curso bíblico.",
        ],
      },
      {
        title: "Historia denominacional",
        items: ["Ver «El esparcimiento del mensaje adventista» y comentar sus puntos principales."],
      },
      {
        title: "Desarrollo personal",
        items: ["Examinar tus actitudes en dos temas: confianza propia, amistad, cortesía o fuerza de voluntad."],
      },
      {
        title: "Salud y bienestar físico",
        items: [
          "Hacer un plan diario de ejercicios y firmar un voto de dedicación.",
          "Comentar las ventajas del estilo de vida adventista según la Biblia.",
        ],
      },
      {
        title: "Vida al aire libre",
        items: [
          "Construir un horno reflector y demostrar su uso.",
          "Acampar dos noches llevando tu mochila con equipo y comida suficiente.",
          "Completar una especialidad nueva de naturaleza o recreación.",
          "Aprobar el examen de Primeros Auxilios de Orientador.",
        ],
      },
    ],
  },
  {
    id: "viajero",
    name: "Viajero",
    color: "#6A1B9A",
    ink: "#FFFFFF",
    soft: "#EFE3F5",
    icon: "mountain",
    age: "14 años",
    sections: [
      {
        title: "Requisitos generales",
        items: [
          "Tener 14 años o estar en noveno grado (o equivalente).",
          "Saber de memoria y explicar el Voto de los Jóvenes Adventistas.",
          "Ser miembro activo del Club de Conquistadores.",
          "Leer tres libros del Club de Libros.",
        ],
      },
      {
        title: "Descubrimiento espiritual",
        items: [
          "Estudiar la obra del Espíritu Santo en tu crecimiento espiritual.",
          "Estudiar y comentar los sucesos antes de la segunda venida.",
          "Descubrir con la Biblia el significado de guardar el sábado.",
          "Tener el certificado vigente de Gemas de Memoria.",
        ],
      },
      {
        title: "Sirviendo a otros",
        items: [
          "Invitar a un amigo a una actividad juvenil de la iglesia o la asociación.",
          "Ayudar a organizar y participar en un proyecto de servicio.",
          "Comentar cómo relacionarte con las personas en el día a día.",
        ],
      },
      {
        title: "La vida en la iglesia",
        items: [
          "Hacer un diagrama de la organización de tu iglesia local y sus departamentos.",
          "Participar en programas de dos departamentos de la iglesia.",
          "Planear con tu grupo una actividad social cada trimestre.",
        ],
      },
      {
        title: "Historia denominacional",
        items: [
          "Explicar el papel de Elena de White en la organización de la iglesia.",
          "Explicar su papel en la expansión mundial de la iglesia.",
          "Explicar su papel en las creencias principales de la iglesia.",
        ],
      },
      {
        title: "Desarrollo personal",
        items: ["Examinar tus actitudes en dos temas: autoestima, relaciones, dinero o presión de grupo."],
      },
      {
        title: "Salud y bienestar físico",
        items: [
          "Hacer un folleto o ayuda visual sobre los peligros del alcohol y el tabaco.",
          "Redactar y firmar un voto personal de no fumar ni beber alcohol.",
          "Organizar una actividad sobre salud (charla, exhibición…).",
        ],
      },
      {
        title: "Vida al aire libre",
        items: [
          "Caminar 25 km con una noche a la intemperie, en grupo y con un consejero.",
          "Completar una especialidad nueva de recreación o naturaleza.",
          "Aprobar el examen de Primeros Auxilios de Viajero.",
        ],
      },
    ],
  },
  {
    id: "guia",
    name: "Guía",
    color: "#E0A100",
    ink: "#2B2100",
    soft: "#FBF0CF",
    icon: "flag",
    age: "15 años",
    sections: [
      {
        title: "Requisitos generales",
        items: [
          "Tener 15 años o estar en décimo grado (o equivalente).",
          "Conocer y comprender la Legión de Honor de los Jóvenes Adventistas.",
          "Ser miembro activo del Club de Conquistadores.",
          "Leer un libro de tu elección del Club de Libros.",
        ],
      },
      {
        title: "Descubrimiento espiritual",
        items: [
          "Comentar cómo recibir los dones del Espíritu según Gálatas.",
          "Estudiar el servicio del Santuario y cómo señala a Jesús.",
          "Estudiar la mayordomía del tiempo, la salud y los bienes.",
          "Tener el certificado vigente de Gemas Bíblicas.",
        ],
      },
      {
        title: "Evangelismo en la comunidad",
        items: [
          "Organizar una visita a un enfermo, adoptar una familia necesitada u otra actividad aprobada.",
          "Participar en una conversación sobre cómo testificar a jóvenes de tu edad.",
        ],
      },
      {
        title: "La vida en la iglesia",
        items: [
          "Hacer un diagrama de la organización de la iglesia mundial, con la División Interamericana.",
          "Planear con tu grupo una actividad social cada trimestre.",
        ],
      },
      {
        title: "Historia denominacional",
        items: [
          "Trazar el desarrollo de la Iglesia Adventista en tu unión y asociación.",
          "Investigar la historia de tu iglesia local.",
        ],
      },
      {
        title: "Desarrollo personal",
        items: ["Examinar tus actitudes en dos temas: profesión, conducta, noviazgo o elección de pareja."],
      },
      {
        title: "Salud y bienestar físico",
        items: [
          "Presentar razones para una vida temperante y firmar un voto de vida saludable.",
          "Hacer dos actividades de salud de la lista (artículo, programa, maratón o examen).",
        ],
      },
      {
        title: "Vida al aire libre",
        items: [
          "Acampar dos noches y comentar el equipo necesario.",
          "Planear y cocinar al fuego una comida de tres platos.",
          "Construir un objeto con amarras (torre, puente…).",
          "Completar una especialidad nueva de naturaleza o recreación.",
          "Aprobar el examen de Primeros Auxilios de Guía.",
        ],
      },
    ],
  },
];

export const CLASS_IDS = PATHFINDER_CLASSES.map((c) => c.id);

export function classById(id: string | null | undefined): PathfinderClass | undefined {
  return PATHFINDER_CLASSES.find((c) => c.id === id);
}

/** Clases anteriores a la que se está haciendo (las que hay que demostrar). */
export function previousClasses(id: ClassId): PathfinderClass[] {
  const i = PATHFINDER_CLASSES.findIndex((c) => c.id === id);
  return i <= 0 ? [] : PATHFINDER_CLASSES.slice(0, i);
}

/** Identificador estable de cada punto de la tarjeta: clase-sección-punto. */
export const itemKey = (cls: ClassId, section: number, item: number) => `${cls}-${section + 1}-${item + 1}`;

export function totalItems(c: PathfinderClass) {
  return c.sections.reduce((n, s) => n + s.items.length, 0);
}

/** Sugerencia de clase por edad (10 → Amigo … 15+ → Guía). */
export function suggestedClass(age: number | null | undefined): ClassId {
  if (!age || age <= 10) return "amigo";
  const idx = Math.min(5, age - 10);
  return PATHFINDER_CLASSES[idx].id;
}
