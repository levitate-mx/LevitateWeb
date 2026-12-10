export const convocatoria2027PdfHref = "/assets/convocatoria-2027.pdf";

export type Primavera2027Genre = {
  title: string;
  text: string;
};

export type Primavera2027Division = {
  division: string;
  ages: string;
  time: string;
};

export type Primavera2027CompetitionBlock = {
  title: string;
  text: string;
};

export const primavera2027MotionGenres: Primavera2027Genre[] = [
  {
    title: "Acrojazz",
    text: "Fusiona jazz técnico y acrobacias contemporáneas para crear coreografías de alto impacto visual.",
  },
  {
    title: "Ballet",
    text: "Técnica clásica, postura, líneas tradicionales y precisión escénica.",
  },
  {
    title: "Bellydance",
    text: "Danza oriental con control corporal, aislamientos, musicalidad y presencia.",
  },
  {
    title: "Contemporáneo",
    text: "Movimiento libre, emocional y técnico con fluidez, intención y propuesta creativa.",
  },
  {
    title: "Folclore",
    text: "Danzas tradicionales que representan identidad, raíces, cultura y presencia escénica.",
  },
  {
    title: "Jazz",
    text: "Estilo libre y expresivo con energía, dinámica, técnica y versatilidad.",
  },
  {
    title: "Lírico",
    text: "Combina técnica, musicalidad e interpretación para contar una historia desde el movimiento.",
  },
  {
    title: "Urbanos",
    text: "Incluye street jazz, commercial, hip hop, waacking, heels, house y fusiones urbanas.",
  },
  {
    title: "Showdance",
    text: "Integra danza, interpretación y narrativa escénica en una propuesta de espectáculo completa.",
  },
  {
    title: "Open",
    text: "Para propuestas que integran estilos, lenguajes o fusiones fuera de un género único.",
  },
];

export const primavera2027AerialGenres: Primavera2027Genre[] = [
  {
    title: "Tela",
    text: "Secuencias suspendidas en tela con amarres, escaladas, figuras, transiciones y caídas acrobáticas.",
  },
  {
    title: "Aro",
    text: "Trabajo sobre aro aéreo con equilibrio, líneas corporales, control y presencia escénica.",
  },
  {
    title: "Trapecio",
    text: "Propuesta aérea sobre barra y cuerdas que combina balance, fuerza, figuras y transiciones.",
  },
  {
    title: "Cuna",
    text: "Trabajo suspendido sobre cuna aérea con control, composición, fluidez y dominio del aparato.",
  },
  {
    title: "Cintas",
    text: "Secuencias aéreas con cintas que integran desplazamiento, líneas, enlaces y musicalidad.",
  },
  {
    title: "Cadenas",
    text: "Rutinas sobre cadenas con fuerza, control corporal, enlaces técnicos y propuesta escénica.",
  },
  {
    title: "Espiral",
    text: "Trabajo en aparato espiral con giros, equilibrio, transiciones y lectura tridimensional del espacio.",
  },
  {
    title: "Luna",
    text: "Propuesta sobre luna aérea con figuras, balance, fluidez y aprovechamiento del aparato.",
  },
  {
    title: "Open Aéreo",
    text: "Para aparatos alternativos o propuestas circenses que no pertenecen a los géneros anteriores.",
  },
];

export const primavera2027Divisions: Primavera2027Division[] = [
  { division: "Baby", ages: "Hasta los 6 años", time: "2:00 - 3:00" },
  { division: "Petite", ages: "De 7 a 10 años", time: "2:00 - 3:00" },
  { division: "Junior", ages: "De 11 a 13 años", time: "2:30 - 3:30" },
  { division: "Teen", ages: "De 14 a 17 años", time: "2:30 - 3:30" },
  { division: "Senior", ages: "18 años en adelante", time: "2:30 - 3:30" },
  { division: "Legacy", ages: "+40 años amateur", time: "2:30 - 3:30" },
];

export const primavera2027MotionBlocks: Primavera2027CompetitionBlock[] = [
  { title: "Bloque 1", text: "Baby + Petite" },
  { title: "Bloque 2", text: "Junior + Teen" },
  { title: "Bloque 3", text: "Senior + Legacy + Relevé" },
];

export const primavera2027AerialBlocks: Primavera2027CompetitionBlock[] = [
  { title: "Bloque 4", text: "Baby + Petite" },
  { title: "Bloque 5", text: "Junior" },
  { title: "Bloque 6", text: "Teen + Legacy" },
  { title: "Bloque 7", text: "Seniors + Relevé" },
];
