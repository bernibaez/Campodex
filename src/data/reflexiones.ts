/**
 * Reflexión diaria: un versículo de la Biblia por día con una idea corta.
 * Se rota por día del año (80 versículos ≈ cambia cada día y se repite cada 80 días).
 * Texto bíblico: Reina-Valera 1960.
 */

export interface Reflexion {
  ref: string;
  text: string;
  idea: string;
}

export const BIBLE_ATTRIBUTION =
  "Texto bíblico tomado de la Reina-Valera 1960 © Sociedades Bíblicas en América Latina, 1960. Renovado © Sociedades Bíblicas Unidas, 1988. Utilizado con permiso.";

export const REFLEXIONES: Reflexion[] = [
  { ref: "Josué 1:9", text: "Mira que te mando que te esfuerces y seas valiente; no temas ni desmayes, porque Jehová tu Dios estará contigo en dondequiera que vayas.", idea: "Ningún sendero es demasiado largo si Dios camina contigo. Hoy da ese paso que te da miedo." },
  { ref: "Filipenses 4:13", text: "Todo lo puedo en Cristo que me fortalece.", idea: "La fuerza no viene de tus músculos ni de tus notas, sino de Quien te sostiene. Pídele fuerzas para lo de hoy." },
  { ref: "Salmos 119:105", text: "Lámpara es a mis pies tu palabra, y lumbrera a mi camino.", idea: "Como la linterna en una caminata nocturna, la Biblia no ilumina todo el bosque, pero sí el próximo paso." },
  { ref: "Proverbios 3:5-6", text: "Fíate de Jehová de todo tu corazón, y no te apoyes en tu propia prudencia. Reconócelo en todos tus caminos, y él enderezará tus veredas.", idea: "Antes de decidir algo importante hoy, ora. Dios conoce el mapa completo." },
  { ref: "Isaías 41:10", text: "No temas, porque yo estoy contigo; no desmayes, porque yo soy tu Dios que te esfuerzo; siempre te ayudaré, siempre te sustentaré con la diestra de mi justicia.", idea: "Dios no promete que no habrá tormentas, promete que no estarás solo en ellas." },
  { ref: "Jeremías 29:11", text: "Porque yo sé los pensamientos que tengo acerca de vosotros, dice Jehová, pensamientos de paz, y no de mal, para daros el fin que esperáis.", idea: "Tu futuro no es un accidente. Dios tiene planes buenos para ti, incluso cuando no los ves." },
  { ref: "Salmos 23:1", text: "Jehová es mi pastor; nada me faltará.", idea: "Un buen pastor conoce a cada oveja por nombre. Dios conoce el tuyo y lo que necesitas hoy." },
  { ref: "Mateo 5:14", text: "Vosotros sois la luz del mundo; una ciudad asentada sobre un monte no se puede esconder.", idea: "Tu uniforme se ve de lejos, y tu actitud también. Que tu luz se note hoy." },
  { ref: "Mateo 5:16", text: "Así alumbre vuestra luz delante de los hombres, para que vean vuestras buenas obras, y glorifiquen a vuestro Padre que está en los cielos.", idea: "Haz hoy una buena obra sin que te lo pidan. Que otros vean a Dios a través de ti." },
  { ref: "1 Timoteo 4:12", text: "Ninguno tenga en poco tu juventud, sino sé ejemplo de los creyentes en palabra, conducta, amor, espíritu, fe y pureza.", idea: "No tienes que esperar a ser adulto para ser ejemplo. Tu club te está mirando." },
  { ref: "Eclesiastés 12:1", text: "Acuérdate de tu Creador en los días de tu juventud…", idea: "La juventud es el mejor momento para conocer a Dios. Dale los primeros minutos de tu día." },
  { ref: "Salmos 46:1", text: "Dios es nuestro amparo y fortaleza, nuestro pronto auxilio en las tribulaciones.", idea: "Como una carpa en la lluvia, Dios es refugio. Corre a Él cuando las cosas se compliquen." },
  { ref: "Juan 3:16", text: "Porque de tal manera amó Dios al mundo, que ha dado a su Hijo unigénito, para que todo aquel que en él cree, no se pierda, mas tenga vida eterna.", idea: "El amor de Dios no es una idea: tiene nombre, Jesús. Y te incluye a ti." },
  { ref: "Romanos 8:28", text: "Y sabemos que a los que aman a Dios, todas las cosas les ayudan a bien, esto es, a los que conforme a su propósito son llamados.", idea: "Hasta el día que salió mal puede formar parte de algo bueno en las manos de Dios." },
  { ref: "Mateo 6:33", text: "Mas buscad primeramente el reino de Dios y su justicia, y todas estas cosas os serán añadidas.", idea: "Pon a Dios primero en tu agenda de hoy y verás cómo se acomoda lo demás." },
  { ref: "Salmos 37:5", text: "Encomienda a Jehová tu camino, y confía en él; y él hará.", idea: "Entregar tus planes a Dios no es rendirse; es dejarlos en las mejores manos." },
  { ref: "Isaías 40:31", text: "pero los que esperan a Jehová tendrán nuevas fuerzas; levantarán alas como las águilas; correrán, y no se cansarán; caminarán, y no se fatigarán.", idea: "Cuando la caminata se hace larga, Dios renueva tus fuerzas. Espera en Él." },
  { ref: "Proverbios 22:6", text: "Instruye al niño en su camino, y aun cuando fuere viejo no se apartará de él.", idea: "Lo que aprendes hoy en el club te acompañará toda la vida. Agradece a quien te enseña." },
  { ref: "Colosenses 3:23", text: "Y todo lo que hagáis, hacedlo de corazón, como para el Señor y no para los hombres;", idea: "Limpiar el campamento o marchar en orden cerrado: hazlo como si fuera para Jesús." },
  { ref: "1 Corintios 10:31", text: "Si, pues, coméis o bebéis, o hacéis otra cosa, hacedlo todo para la gloria de Dios.", idea: "Hasta lo más sencillo, como comer bien y descansar, puede honrar a Dios." },
  { ref: "Salmos 19:1", text: "Los cielos cuentan la gloria de Dios, y el firmamento anuncia la obra de sus manos.", idea: "Esta noche mira las estrellas. Cada una es una firma del Creador." },
  { ref: "Génesis 1:1", text: "En el principio creó Dios los cielos y la tierra.", idea: "Todo lo que exploras en la naturaleza empezó en la mente de Dios. Míralo con asombro." },
  { ref: "Juan 14:6", text: "Jesús le dijo: Yo soy el camino, y la verdad, y la vida; nadie viene al Padre, sino por mí.", idea: "No necesitas una brújula complicada: Jesús es el camino. Síguelo." },
  { ref: "Juan 15:13", text: "Nadie tiene mayor amor que este, que uno ponga su vida por sus amigos.", idea: "Jesús dio todo por sus amigos. ¿Qué puedes dar tú hoy por los tuyos?" },
  { ref: "Proverbios 17:17", text: "En todo tiempo ama el amigo, y es como un hermano en tiempo de angustia.", idea: "Un verdadero amigo aparece en los días difíciles. Escríbele hoy a alguien que lo necesite." },
  { ref: "Eclesiastés 4:9", text: "Mejores son dos que uno; porque tienen mejor paga de su trabajo.", idea: "Por eso existen las unidades: juntos se llega más lejos. Ayuda a tu compañero." },
  { ref: "1 Juan 4:19", text: "Nosotros le amamos a él, porque él nos amó primero.", idea: "No tienes que ganarte el amor de Dios. Ya lo tienes; responde con gratitud." },
  { ref: "1 Corintios 13:4", text: "El amor es sufrido, es benigno; el amor no tiene envidia, el amor no es jactancioso, no se envanece;", idea: "Practica la paciencia hoy con alguien que te cuesta. Eso también es amor." },
  { ref: "Gálatas 6:9", text: "No nos cansemos, pues, de hacer bien; porque a su tiempo segaremos, si no desmayamos.", idea: "Las especialidades no se terminan en un día, y el carácter tampoco. Sigue adelante." },
  { ref: "Efesios 4:32", text: "Antes sed benignos unos con otros, misericordiosos, perdonándoos unos a otros, como Dios también os perdonó a vosotros en Cristo.", idea: "¿Hay alguien a quien debas perdonar? Hoy es un buen día para hacerlo." },
  { ref: "Miqueas 6:8", text: "Oh hombre, él te ha declarado lo que es bueno, y qué pide Jehová de ti: solamente hacer justicia, y amar misericordia, y humillarte ante tu Dios.", idea: "Ser justo, ser bondadoso y ser humilde: tres metas para hoy." },
  { ref: "Salmos 121:1-2", text: "Alzaré mis ojos a los montes; ¿De dónde vendrá mi socorro? Mi socorro viene de Jehová, que hizo los cielos y la tierra.", idea: "El mismo Dios que hizo las montañas te ayuda a subir las tuyas." },
  { ref: "Salmos 118:24", text: "Este es el día que hizo Jehová; nos gozaremos y alegraremos en él.", idea: "Hoy es un regalo. Busca tres razones para estar agradecido." },
  { ref: "Lamentaciones 3:22-23", text: "Por la misericordia de Jehová no hemos sido consumidos, porque nunca decayeron sus misericordias. Nuevas son cada mañana; grande es tu fidelidad.", idea: "Ayer ya pasó. Cada mañana Dios te da una nueva oportunidad." },
  { ref: "Mateo 11:28", text: "Venid a mí todos los que estáis trabajados y cargados, y yo os haré descansar.", idea: "Si estás cansado o preocupado, Jesús te invita a descansar en Él." },
  { ref: "Filipenses 4:6", text: "Por nada estéis afanosos, sino sean conocidas vuestras peticiones delante de Dios en toda oración y ruego, con acción de gracias.", idea: "Convierte cada preocupación de hoy en una oración." },
  { ref: "1 Pedro 5:7", text: "echando toda vuestra ansiedad sobre él, porque él tiene cuidado de vosotros.", idea: "Tu mochila pesa menos cuando le das a Dios lo que no puedes cargar." },
  { ref: "Santiago 1:5", text: "Y si alguno de vosotros tiene falta de sabiduría, pídala a Dios, el cual da a todos abundantemente y sin reproche, y le será dada.", idea: "¿No sabes qué hacer? Pide sabiduría. Dios la da sin regañarte." },
  { ref: "Proverbios 16:3", text: "Encomienda a Jehová tus obras, y tus pensamientos serán afirmados.", idea: "Antes de empezar tu tarea o tu especialidad, entrégasela a Dios." },
  { ref: "Salmos 27:1", text: "Jehová es mi luz y mi salvación; ¿de quién temeré? Jehová es la fortaleza de mi vida; ¿de quién he de atemorizarme?", idea: "Con Dios como tu luz, la oscuridad pierde su poder." },
  { ref: "Deuteronomio 31:6", text: "Esforzaos y cobrad ánimo; no temáis, ni tengáis miedo de ellos, porque Jehová tu Dios es el que va contigo; no te dejará, ni te desamparará.", idea: "Dios va delante de ti. No hay reto de hoy que Él no conozca." },
  { ref: "2 Timoteo 1:7", text: "Porque no nos ha dado Dios espíritu de cobardía, sino de poder, de amor y de dominio propio.", idea: "Poder para actuar, amor para servir y dominio propio para elegir bien." },
  { ref: "Hebreos 13:8", text: "Jesucristo es el mismo ayer, y hoy, y por los siglos.", idea: "Todo cambia, pero Jesús no. Puedes confiar en Él siempre." },
  { ref: "Apocalipsis 14:7", text: "diciendo a gran voz: Temed a Dios, y dadle gloria, porque la hora de su juicio ha llegado; y adorad a aquel que hizo el cielo y la tierra, el mar y las fuentes de las aguas.", idea: "Adorar al Creador es reconocer que todo lo que tenemos viene de Él." },
  { ref: "Éxodo 20:8", text: "Acuérdate del día de reposo para santificarlo.", idea: "El sábado es una cita semanal con Dios. Prepárate para disfrutarla." },
  { ref: "Marcos 2:27", text: "También les dijo: El día de reposo fue hecho por causa del hombre, y no el hombre por causa del día de reposo.", idea: "El sábado es un regalo para ti: descanso, familia, naturaleza y Dios." },
  { ref: "Juan 14:3", text: "Y si me fuere y os preparare lugar, vendré otra vez, y os tomaré a mí mismo, para que donde yo estoy, vosotros también estéis.", idea: "El mejor camporee será cuando Jesús vuelva. Él está preparando tu lugar." },
  { ref: "Apocalipsis 21:4", text: "Enjugará Dios toda lágrima de los ojos de ellos; y ya no habrá muerte, ni habrá más llanto, ni clamor, ni dolor; porque las primeras cosas pasaron.", idea: "Un día no habrá más dolor. Esa esperanza nos da fuerzas hoy." },
  { ref: "Mateo 28:19", text: "Por tanto, id, y haced discípulos a todas las naciones, bautizándolos en el nombre del Padre, y del Hijo, y del Espíritu Santo;", idea: "La misión empieza cerca: tu casa, tu escuela, tu club. Comparte a Jesús." },
  { ref: "Marcos 16:15", text: "Y les dijo: Id por todo el mundo y predicad el evangelio a toda criatura.", idea: "Compartir esta reflexión ya es una forma de predicar. ¡Hazlo!" },
  { ref: "Romanos 12:2", text: "No os conforméis a este siglo, sino transformaos por medio de la renovación de vuestro entendimiento, para que comprobéis cuál sea la buena voluntad de Dios, agradable y perfecta.", idea: "No tienes que seguir a la multitud. Deja que Dios renueve tu forma de pensar." },
  { ref: "Romanos 12:21", text: "No seas vencido de lo malo, sino vence con el bien el mal.", idea: "Si alguien te trata mal hoy, responde con bien. Así se gana de verdad." },
  { ref: "Salmos 51:10", text: "Crea en mí, oh Dios, un corazón limpio, y renueva un espíritu recto dentro de mí.", idea: "Haz de este versículo tu oración de hoy." },
  { ref: "Salmos 119:9", text: "¿Con qué limpiará el joven su camino? Con guardar tu palabra.", idea: "La Palabra de Dios es la mejor guía para tomar decisiones limpias." },
  { ref: "Salmos 119:11", text: "En mi corazón he guardado tus dichos, para no pecar contra ti.", idea: "Memoriza este versículo hoy. Lo que guardas en el corazón te protege." },
  { ref: "1 Juan 1:9", text: "Si confesamos nuestros pecados, él es fiel y justo para perdonar nuestros pecados, y limpiarnos de toda maldad.", idea: "No importa el error, Dios está listo para perdonarte y empezar de nuevo." },
  { ref: "Gálatas 5:22-23", text: "Mas el fruto del Espíritu es amor, gozo, paz, paciencia, benignidad, bondad, fe, mansedumbre, templanza; contra tales cosas no hay ley.", idea: "Escoge uno de estos frutos y practícalo todo el día." },
  { ref: "Filipenses 4:8", text: "Por lo demás, hermanos, todo lo que es verdadero, todo lo honesto, todo lo justo, todo lo puro, todo lo amable, todo lo que es de buen nombre; si hay virtud alguna, si algo digno de alabanza, en esto pensad.", idea: "Cuida lo que ves, escuchas y piensas. Llena tu mente de cosas buenas." },
  { ref: "Proverbios 4:23", text: "Sobre toda cosa guardada, guarda tu corazón; porque de él mana la vida.", idea: "Tu corazón es como la fuente del campamento: si está limpia, todo lo demás también." },
  { ref: "Proverbios 15:1", text: "La blanda respuesta quita la ira; mas la palabra áspera hace subir el furor.", idea: "Hoy, cuando alguien se enoje, prueba responder con calma." },
  { ref: "Santiago 1:19", text: "Por esto, mis amados hermanos, todo hombre sea pronto para oír, tardo para hablar, tardo para airarse;", idea: "Escucha más de lo que hablas. Es una gran habilidad de líder." },
  { ref: "Salmos 34:8", text: "Gustad, y ved que es bueno Jehová; dichoso el hombre que confía en él.", idea: "La mejor manera de conocer a Dios es experimentarlo. Pruébalo hoy." },
  { ref: "Isaías 26:3", text: "Tú guardarás en completa paz a aquel cuyo pensamiento en ti persevera; porque en ti ha confiado.", idea: "Cuando tu mente se llene de ruido, enfócala en Dios y encontrarás paz." },
  { ref: "Juan 16:33", text: "Estas cosas os he hablado para que en mí tengáis paz. En el mundo tendréis aflicción; pero confiad, yo he vencido al mundo.", idea: "Los problemas son reales, pero Jesús ya ganó. Ten ánimo." },
  { ref: "Sofonías 3:17", text: "Jehová está en medio de ti, poderoso, él salvará; se gozará sobre ti con alegría, callará de amor, se regocijará sobre ti con cánticos.", idea: "Dios se alegra por ti. Literalmente canta de gozo por ti." },
  { ref: "Salmos 139:14", text: "Te alabaré; porque formidables, maravillosas son tus obras; estoy maravillado, y mi alma lo sabe muy bien.", idea: "Tú también eres una obra maravillosa de Dios. No lo olvides." },
  { ref: "Mateo 22:37", text: "Jesús le dijo: Amarás al Señor tu Dios con todo tu corazón, y con toda tu alma, y con toda tu mente.", idea: "Amar a Dios con todo: lo que sientes, lo que eres y lo que piensas." },
  { ref: "Juan 13:35", text: "En esto conocerán todos que sois mis discípulos, si tuviereis amor los unos con los otros.", idea: "La mejor insignia de un cristiano es el amor. Que se vea en tu club." },
  { ref: "Hechos 1:8", text: "pero recibiréis poder, cuando haya venido sobre vosotros el Espíritu Santo, y me seréis testigos en Jerusalén, en toda Judea, en Samaria, y hasta lo último de la tierra.", idea: "El Espíritu Santo te da poder para contar lo que Dios ha hecho por ti." },
  { ref: "Salmos 133:1", text: "¡Mirad cuán bueno y cuán delicioso es habitar los hermanos juntos en armonía!", idea: "Un club unido es una bendición. Sé tú quien construye la armonía." },
  { ref: "Proverbios 6:6", text: "Ve a la hormiga, oh perezoso, mira sus caminos, y sé sabio;", idea: "La naturaleza enseña: la hormiga trabaja sin que nadie la obligue. ¿Y tú?" },
  { ref: "Job 12:7", text: "Y en efecto, pregunta ahora a las bestias, y ellas te enseñarán; a las aves de los cielos, y ellas te lo mostrarán;", idea: "Cada especialidad de naturaleza es una clase con Dios como Maestro." },
  { ref: "Mateo 6:26", text: "Mirad las aves del cielo, que no siembran, ni siegan, ni recogen en graneros; y vuestro Padre celestial las alimenta. ¿No valéis vosotros mucho más que ellas?", idea: "Si Dios cuida de cada pájaro, ¿cuánto más cuidará de ti?" },
  { ref: "Mateo 6:34", text: "Así que, no os afanéis por el día de mañana, porque el día de mañana traerá su afán. Basta a cada día su propio mal.", idea: "Vive el día de hoy con Dios. Mañana Él también estará ahí." },
  { ref: "2 Corintios 5:17", text: "De modo que si alguno está en Cristo, nueva criatura es; las cosas viejas pasaron; he aquí todas son hechas nuevas.", idea: "Con Jesús siempre hay un nuevo comienzo. Hoy puede ser el tuyo." },
  { ref: "Isaías 43:2", text: "Cuando pases por las aguas, yo estaré contigo; y si por los ríos, no te anegarán. Cuando pases por el fuego, no te quemarás, ni la llama arderá en ti.", idea: "No importa lo que atravieses, Dios cruza contigo." },
  { ref: "Salmos 91:11", text: "Pues a sus ángeles mandará acerca de ti, que te guarden en todos tus caminos.", idea: "En cada caminata y en cada viaje, los ángeles de Dios te acompañan." },
  { ref: "Nahúm 1:7", text: "Jehová es bueno, fortaleza en el día de la angustia; y conoce a los que en él confían.", idea: "Dios te conoce personalmente y es tu fortaleza en los días difíciles." },
  { ref: "Proverbios 18:10", text: "Torre fuerte es el nombre de Jehová; a él correrá el justo, y será levantado.", idea: "Cuando necesites protección, corre a Dios en oración." },
];

/** Reflexión de un día: cambia cada día y es la misma para todos. */
export function reflexionDelDia(date = new Date()): Reflexion & { index: number } {
  const start = new Date(date.getFullYear(), 0, 0);
  const day = Math.floor((date.getTime() - start.getTime()) / 86400000);
  const index = (day + date.getFullYear() * 7) % REFLEXIONES.length;
  return { ...REFLEXIONES[index], index };
}

/** Texto para compartir por WhatsApp u otra app. */
export function textoParaCompartir(r: Reflexion) {
  return `📖 Reflexión del día\n\n«${r.text}»\n— ${r.ref} (RVR1960)\n\n${r.idea}\n\nEnviado desde CampoDex`;
}
