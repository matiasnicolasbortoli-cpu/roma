import type { TipoRegistro } from './db'

/** Acciones de ejemplo del test inicial. Cada área tiene tres niveles (nota 1-3, 4-6 y 7-10) con tres acciones, por orden de entrada. `min`: minutos por semana. */
export interface AccionBase { texto: string; tipo: 'habito' | 'tarea' | 'regla'; frecuencia?: string; minimo?: string; min?: number; registro?: TipoRegistro; registroMin?: number }
export const ACCIONES: Record<string, AccionBase[][]> = {
  entreno: [
    [
      { texto: "Caminar 15 minutos", tipo: "habito", frecuencia: "3 por semana", minimo: "5 minutos", min: 45 },
      { texto: "Fuerza en casa 15 minutos", tipo: "habito", frecuencia: "2 por semana", minimo: "Una serie de sentadillas", min: 30 },
      { texto: "Dejar la ropa lista la noche antes", tipo: "habito", frecuencia: "2 por semana", minimo: "Solo las zapatillas" },
    ],
    [
      { texto: "Entrenar fuerza 40 minutos", tipo: "habito", frecuencia: "2 por semana", minimo: "15 minutos", min: 80, registro: "entreno", registroMin: 40 },
      { texto: "Caminar 30 minutos", tipo: "habito", frecuencia: "2 por semana", minimo: "10 minutos", min: 60 },
      { texto: "Apuntar ejercicios y pesos al terminar", tipo: "regla", frecuencia: "En cada entreno", minimo: "El ejercicio principal" },
    ],
    [
      { texto: "Entrenar fuerza 55 minutos", tipo: "habito", frecuencia: "3 por semana", minimo: "20 minutos", min: 165, registro: "entreno", registroMin: 55 },
      { texto: "Subir peso o repeticiones en un ejercicio", tipo: "habito", frecuencia: "1 por semana", minimo: "Igualar la semana anterior" },
      { texto: "Movilidad 10 minutos", tipo: "habito", frecuencia: "2 por semana", minimo: "3 minutos", min: 20 },
    ],
  ],
  correr: [
    [
      { texto: "Caminar rápido 20 minutos", tipo: "habito", frecuencia: "2 por semana", minimo: "10 minutos", min: 40 },
      { texto: "Alternar 1 minuto de trote y 2 caminando durante 15 minutos", tipo: "habito", frecuencia: "1 por semana", minimo: "5 minutos", min: 15 },
      { texto: "Elegir una ruta cerca de casa y un día fijo", tipo: "tarea", minimo: "Elegir el día" },
    ],
    [
      { texto: "Correr 25 minutos, caminando cuando haga falta", tipo: "habito", frecuencia: "2 por semana", minimo: "10 minutos", min: 50, registro: "carrera", registroMin: 25 },
      { texto: "Salida más larga y sin prisa, 35 minutos", tipo: "habito", frecuencia: "1 por semana", minimo: "20 minutos", min: 35 },
      { texto: "Ir a un ritmo que me deje hablar", tipo: "regla", frecuencia: "En cada salida", minimo: "Los primeros 10 minutos" },
    ],
    [
      { texto: "Correr 35 minutos", tipo: "habito", frecuencia: "3 por semana", minimo: "15 minutos", min: 105, registro: "carrera", registroMin: 35 },
      { texto: "Tirada larga de 60 minutos", tipo: "habito", frecuencia: "1 por semana", minimo: "40 minutos", min: 60 },
      { texto: "Apuntarme a una carrera con fecha", tipo: "tarea", minimo: "Mirar 2 opciones" },
    ],
  ],
  salud: [
    [
      { texto: "Beber un vaso de agua en cada comida", tipo: "habito", frecuencia: "Cada día", minimo: "Un vaso" },
      { texto: "Cocinar la cena en casa", tipo: "habito", frecuencia: "2 por semana", minimo: "Un plato sin cocinar", min: 60 },
      { texto: "Comprar fruta para la semana", tipo: "habito", frecuencia: "1 por semana", minimo: "3 piezas", min: 15 },
    ],
    [
      { texto: "Comer verdura en una comida", tipo: "habito", frecuencia: "Cada día", minimo: "Media ración" },
      { texto: "Cocinar para varios días", tipo: "habito", frecuencia: "1 por semana", minimo: "Dejar 2 comidas", min: 75 },
      { texto: "Hacer la compra con lista", tipo: "habito", frecuencia: "1 por semana", minimo: "Apuntar 5 cosas", min: 10 },
    ],
    [
      { texto: "Preparar las comidas de diario", tipo: "habito", frecuencia: "1 por semana", minimo: "3 comidas", min: 120 },
      { texto: "Proteína y verdura en la comida y la cena", tipo: "habito", frecuencia: "5 por semana", minimo: "En una de las dos" },
      { texto: "Probar una receta nueva", tipo: "habito", frecuencia: "2 al mes", minimo: "Elegirla", min: 20 },
    ],
  ],
  descanso: [
    [
      { texto: "Acostarme 15 minutos antes que ahora", tipo: "habito", frecuencia: "4 por semana", minimo: "5 minutos antes" },
      { texto: "Dejar el móvil lejos de la cama", tipo: "habito", frecuencia: "3 por semana", minimo: "En silencio y boca abajo" },
      { texto: "Apuntar cuánto he dormido", tipo: "habito", frecuencia: "Cada día", minimo: "A ojo", registro: "sueno" },
    ],
    [
      { texto: "Acostarme a la misma hora", tipo: "habito", frecuencia: "5 por semana", minimo: "Con media hora de margen" },
      { texto: "Los últimos 20 minutos del día sin pantallas", tipo: "habito", frecuencia: "4 por semana", minimo: "5 minutos" },
      { texto: "Nada de café por la tarde", tipo: "regla", frecuencia: "Siempre", minimo: "Uno, antes de las 16:00" },
    ],
    [
      { texto: "Dormir 7 horas o más", tipo: "habito", frecuencia: "6 por semana", minimo: "6 horas y media", registro: "sueno", registroMin: 7 },
      { texto: "Levantarme a la misma hora también en fin de semana", tipo: "regla", frecuencia: "Siempre", minimo: "Con una hora de margen" },
      { texto: "Rutina tranquila de 10 minutos antes de dormir", tipo: "habito", frecuencia: "4 por semana", minimo: "3 minutos", min: 40 },
    ],
  ],
  mente: [
    [
      { texto: "Respirar despacio 2 minutos", tipo: "habito", frecuencia: "Cada día", minimo: "3 respiraciones", min: 14 },
      { texto: "Pasear 10 minutos sin móvil", tipo: "habito", frecuencia: "2 por semana", minimo: "5 minutos", min: 20 },
      { texto: "Escribir cómo estoy", tipo: "habito", frecuencia: "3 por semana", minimo: "Una palabra", min: 5, registro: "diario" },
    ],
    [
      { texto: "Meditar 5 minutos", tipo: "habito", frecuencia: "4 por semana", minimo: "1 minuto", min: 20 },
      { texto: "Escribir el diario 5 minutos", tipo: "habito", frecuencia: "4 por semana", minimo: "Una frase", min: 20, registro: "diario" },
      { texto: "Contarle a alguien de confianza cómo estoy", tipo: "habito", frecuencia: "1 por semana", minimo: "Un mensaje" },
    ],
    [
      { texto: "Meditar 10 minutos", tipo: "habito", frecuencia: "5 por semana", minimo: "3 minutos", min: 50 },
      { texto: "Escribir qué me dio energía y qué me la quitó", tipo: "habito", frecuencia: "1 por semana", minimo: "Una línea", min: 10 },
      { texto: "Una tarde sin obligaciones", tipo: "habito", frecuencia: "2 al mes", minimo: "Una hora" },
    ],
  ],
  estudios: [
    [
      { texto: "Estudiar 25 minutos sin móvil", tipo: "habito", frecuencia: "3 por semana", minimo: "10 minutos", min: 75, registro: "estudio", registroMin: 25 },
      { texto: "Apuntar los exámenes y entregas que vienen", tipo: "tarea", minimo: "Los del próximo mes" },
      { texto: "Preguntar una duda a un compañero o profesor", tipo: "habito", frecuencia: "1 por semana", minimo: "Dejarla escrita" },
    ],
    [
      { texto: "Estudiar 50 minutos", tipo: "habito", frecuencia: "4 por semana", minimo: "25 minutos", min: 200, registro: "estudio", registroMin: 50 },
      { texto: "Hacer ejercicios sin mirar los apuntes, 30 minutos", tipo: "habito", frecuencia: "1 por semana", minimo: "Un ejercicio", min: 30 },
      { texto: "Repasar lo de clase el mismo día, 15 minutos", tipo: "habito", frecuencia: "3 por semana", minimo: "5 minutos", min: 45 },
    ],
    [
      { texto: "Estudiar 50 minutos", tipo: "habito", frecuencia: "6 por semana", minimo: "25 minutos", min: 300, registro: "estudio", registroMin: 50 },
      { texto: "Hacer un simulacro con tiempo", tipo: "habito", frecuencia: "2 al mes", minimo: "Una parte", min: 23 },
      { texto: "Explicar un tema en voz alta sin apuntes, 15 minutos", tipo: "habito", frecuencia: "1 por semana", minimo: "2 minutos", min: 15 },
    ],
  ],
  idiomas: [
    [
      { texto: "Practicar 10 minutos con una app o un vídeo", tipo: "habito", frecuencia: "4 por semana", minimo: "3 minutos", min: 40, registro: "ingles", registroMin: 10 },
      { texto: "Escuchar una canción leyendo la letra", tipo: "habito", frecuencia: "2 por semana", minimo: "El estribillo", min: 10 },
      { texto: "Aprender 5 palabras que use en mi día", tipo: "habito", frecuencia: "2 por semana", minimo: "2 palabras", min: 10 },
    ],
    [
      { texto: "Estudiar 20 minutos", tipo: "habito", frecuencia: "4 por semana", minimo: "5 minutos", min: 80, registro: "ingles", registroMin: 20 },
      { texto: "Hablar en voz alta 5 minutos", tipo: "habito", frecuencia: "3 por semana", minimo: "1 minuto", min: 15 },
      { texto: "Ver un capítulo con subtítulos en ese idioma", tipo: "habito", frecuencia: "1 por semana", minimo: "10 minutos", min: 30 },
    ],
    [
      { texto: "Conversar 30 minutos con alguien", tipo: "habito", frecuencia: "1 por semana", minimo: "10 minutos", min: 30 },
      { texto: "Leer o escuchar algo que me interese 20 minutos", tipo: "habito", frecuencia: "4 por semana", minimo: "5 minutos", min: 80, registro: "ingles", registroMin: 20 },
      { texto: "Escribir un texto corto y corregirlo", tipo: "habito", frecuencia: "1 por semana", minimo: "3 frases", min: 20 },
    ],
  ],
  trabajo: [
    [
      { texto: "Mirar ofertas o cursos 15 minutos y guardar uno que encaje", tipo: "habito", frecuencia: "2 por semana", minimo: "5 minutos", min: 30 },
      { texto: "Poner al día mi currículum", tipo: "tarea", minimo: "El último puesto" },
      { texto: "Escribir qué quiero cambiar de mi trabajo", tipo: "tarea", minimo: "3 líneas" },
    ],
    [
      { texto: "Aprender algo útil para mi trabajo 30 minutos", tipo: "habito", frecuencia: "2 por semana", minimo: "10 minutos", min: 60 },
      { texto: "Enviar una candidatura adaptada", tipo: "habito", frecuencia: "1 por semana", minimo: "Elegir la oferta", min: 40 },
      { texto: "Escribir a un contacto de mi sector", tipo: "habito", frecuencia: "2 al mes", minimo: "Elegir a quién" },
    ],
    [
      { texto: "Formarme 45 minutos", tipo: "habito", frecuencia: "3 por semana", minimo: "15 minutos", min: 135 },
      { texto: "Pedir opinión sobre mi trabajo a alguien con más experiencia", tipo: "habito", frecuencia: "1 al mes", minimo: "Una pregunta" },
      { texto: "Guardar un logro con su dato", tipo: "habito", frecuencia: "2 al mes", minimo: "Una línea" },
    ],
  ],
  negocio: [
    [
      { texto: "Dedicar 25 minutos a mi idea", tipo: "habito", frecuencia: "2 por semana", minimo: "10 minutos", min: 50, registro: "negocio", registroMin: 25 },
      { texto: "Hablar con una persona que podría ser cliente", tipo: "habito", frecuencia: "1 por semana", minimo: "Elegir a quién", min: 20, registro: "conversacion" },
      { texto: "Resumir mi idea en 3 líneas: problema, cliente y solución", tipo: "tarea", minimo: "Un borrador" },
    ],
    [
      { texto: "Bloque de 50 minutos", tipo: "habito", frecuencia: "4 por semana", minimo: "25 minutos", min: 200, registro: "negocio", registroMin: 50 },
      { texto: "Proponer mi producto o servicio a 3 personas", tipo: "habito", frecuencia: "1 por semana", minimo: "A una", min: 45 },
      { texto: "Preparar un ejemplo que pueda enseñar", tipo: "tarea", minimo: "Una foto o un boceto" },
    ],
    [
      { texto: "Bloque de 90 minutos", tipo: "habito", frecuencia: "4 por semana", minimo: "30 minutos", min: 360, registro: "negocio", registroMin: 90 },
      { texto: "Retomar el contacto con interesados o clientes anteriores", tipo: "habito", frecuencia: "1 por semana", minimo: "Un mensaje", min: 30 },
      { texto: "Revisar ingresos, gastos y horas por cliente", tipo: "habito", frecuencia: "1 al mes", minimo: "Solo ingresos", min: 8 },
    ],
  ],
  dinero: [
    [
      { texto: "Apuntar lo que gasto", tipo: "habito", frecuencia: "Cada día", minimo: "El gasto más grande", min: 14, registro: "dinero" },
      { texto: "Hacer la lista de mis gastos fijos", tipo: "tarea", minimo: "Los 3 mayores" },
      { texto: "Esperar 24 horas antes de una compra no prevista", tipo: "regla", frecuencia: "Siempre", minimo: "Esperar 1 hora" },
    ],
    [
      { texto: "Revisar los gastos 10 minutos", tipo: "habito", frecuencia: "1 por semana", minimo: "Mirar el saldo", min: 10 },
      { texto: "Apartar una cantidad el día que cobro", tipo: "habito", frecuencia: "1 al mes", minimo: "Una cantidad simbólica" },
      { texto: "Cancelar una suscripción que no uso", tipo: "tarea", minimo: "Hacer la lista" },
    ],
    [
      { texto: "Comparar lo gastado con mi presupuesto 15 minutos", tipo: "habito", frecuencia: "1 por semana", minimo: "Solo el total", min: 15 },
      { texto: "Apartar un porcentaje fijo de cada ingreso", tipo: "regla", frecuencia: "En cada cobro", minimo: "La mitad" },
      { texto: "Buscar mejor precio para un gasto fijo", tipo: "habito", frecuencia: "1 al mes", minimo: "Mirar una alternativa", min: 10 },
    ],
  ],
  pareja: [
    [
      { texto: "Hablar 10 minutos sin pantallas", tipo: "habito", frecuencia: "3 por semana", minimo: "Preguntar qué tal el día" },
      { texto: "Proponer un plan sencillo", tipo: "habito", frecuencia: "2 al mes", minimo: "Un paseo" },
      { texto: "Dar las gracias por algo concreto", tipo: "habito", frecuencia: "2 por semana", minimo: "Un mensaje" },
    ],
    [
      { texto: "Pasar un rato juntos sin móvil", tipo: "habito", frecuencia: "1 por semana", minimo: "30 minutos" },
      { texto: "Hablar de cómo estamos", tipo: "habito", frecuencia: "1 al mes", minimo: "Una pregunta" },
      { texto: "Encargarme de algo sin que me lo pida", tipo: "habito", frecuencia: "1 por semana", minimo: "Algo pequeño" },
    ],
    [
      { texto: "Reservar una tarde o una noche para los dos", tipo: "habito", frecuencia: "1 por semana", minimo: "Una hora" },
      { texto: "Organizar un plan especial", tipo: "habito", frecuencia: "1 al mes", minimo: "Una cena en casa" },
      { texto: "Hablar de planes y metas en común", tipo: "habito", frecuencia: "1 al mes", minimo: "10 minutos" },
    ],
  ],
  familia: [
    [
      { texto: "Escribir a alguien que echo de menos", tipo: "habito", frecuencia: "1 por semana", minimo: "Un audio corto" },
      { texto: "Llamar 10 minutos a un familiar", tipo: "habito", frecuencia: "1 por semana", minimo: "Un mensaje" },
      { texto: "Decir que sí a un plan", tipo: "habito", frecuencia: "1 al mes", minimo: "Ir un rato" },
    ],
    [
      { texto: "Llamar a un familiar o amigo", tipo: "habito", frecuencia: "2 por semana", minimo: "Un audio" },
      { texto: "Proponer una quedada", tipo: "habito", frecuencia: "2 al mes", minimo: "Un café" },
      { texto: "Apuntar cumpleaños y fechas importantes", tipo: "tarea", minimo: "Los 5 más cercanos" },
    ],
    [
      { texto: "Comer o cenar con familia o amigos", tipo: "habito", frecuencia: "1 por semana", minimo: "Un café" },
      { texto: "Organizar un plan de grupo", tipo: "habito", frecuencia: "1 al mes", minimo: "Proponer la fecha" },
      { texto: "Guardar el móvil cuando quedo con alguien", tipo: "regla", frecuencia: "Siempre", minimo: "Durante la comida" },
    ],
  ],
  creat: [
    [
      { texto: "Dedicar 15 minutos a mi afición", tipo: "habito", frecuencia: "2 por semana", minimo: "5 minutos", min: 30 },
      { texto: "Dejar el material a la vista", tipo: "tarea", minimo: "Sacar una sola cosa" },
      { texto: "Elegir un proyecto pequeño para este mes", tipo: "tarea", minimo: "Apuntar 3 ideas" },
    ],
    [
      { texto: "Dedicar 40 minutos", tipo: "habito", frecuencia: "2 por semana", minimo: "15 minutos", min: 80 },
      { texto: "Enseñar algo que he hecho", tipo: "habito", frecuencia: "1 al mes", minimo: "A una persona" },
      { texto: "Terminar un proyecto a medias", tipo: "tarea", minimo: "Decidir el siguiente paso" },
    ],
    [
      { texto: "Dedicar 60 minutos", tipo: "habito", frecuencia: "3 por semana", minimo: "20 minutos", min: 180 },
      { texto: "Terminar una pieza o un proyecto", tipo: "habito", frecuencia: "1 al mes", minimo: "Acabar una parte" },
      { texto: "Probar una técnica nueva", tipo: "habito", frecuencia: "2 al mes", minimo: "Ver un vídeo", min: 15 },
    ],
  ],
  lectura: [
    [
      { texto: "Leer 5 páginas", tipo: "habito", frecuencia: "4 por semana", minimo: "Una página", min: 40 },
      { texto: "Elegir un libro que me apetezca", tipo: "tarea", minimo: "Pedir una recomendación" },
      { texto: "Cambiar 10 minutos de redes por lectura", tipo: "habito", frecuencia: "2 por semana", minimo: "3 minutos", min: 20 },
    ],
    [
      { texto: "Leer 15 páginas", tipo: "habito", frecuencia: "4 por semana", minimo: "5 páginas", min: 100 },
      { texto: "Apuntar una idea útil de lo que leo", tipo: "habito", frecuencia: "1 por semana", minimo: "Una frase" },
      { texto: "Escuchar un pódcast o audiolibro en un trayecto", tipo: "habito", frecuencia: "2 por semana", minimo: "10 minutos" },
    ],
    [
      { texto: "Leer 25 páginas", tipo: "habito", frecuencia: "5 por semana", minimo: "10 páginas", min: 200 },
      { texto: "Poner en práctica una idea", tipo: "habito", frecuencia: "2 al mes", minimo: "Escribir cuál" },
      { texto: "Resumir cada libro en 5 líneas", tipo: "regla", frecuencia: "Al terminarlo", minimo: "Una línea" },
    ],
  ],
  movil: [
    [
      { texto: "Apuntar mis horas de pantalla", tipo: "habito", frecuencia: "Cada día", minimo: "Mirar el dato", registro: "movil" },
      { texto: "Comer sin móvil", tipo: "habito", frecuencia: "3 por semana", minimo: "Los primeros 10 minutos" },
      { texto: "Quitar las notificaciones de una app que me distrae", tipo: "tarea", minimo: "Silenciarla un día" },
    ],
    [
      { texto: "Empezar el día con 20 minutos sin móvil", tipo: "habito", frecuencia: "5 por semana", minimo: "5 minutos" },
      { texto: "Poner un límite diario a la app que más uso", tipo: "tarea", minimo: "Un límite amplio" },
      { texto: "Una tarde sin redes", tipo: "habito", frecuencia: "1 por semana", minimo: "Una hora" },
    ],
    [
      { texto: "Mirar las redes en un solo rato del día", tipo: "habito", frecuencia: "5 por semana", minimo: "En dos ratos" },
      { texto: "Dejar el móvil en otra habitación al trabajar o estudiar", tipo: "regla", frecuencia: "Siempre", minimo: "En silencio y fuera de la vista" },
      { texto: "Medio día sin móvil", tipo: "habito", frecuencia: "2 al mes", minimo: "2 horas" },
    ],
  ],
}
