// Guion por secciones. Cada sección tiene un rótulo opcional (kicker) y frases
// cortas con su palabra clave (`highlight`, texto exacto dentro de la frase;
// null = resaltar la frase completa). Los tiempos de cada frase se reparten
// automáticamente dentro de la sección según su largo.
export type Phrase = [text: string, highlight: string | null];

export type Section = {
  start: number; // segundos
  end: number;
  kicker: string | null;
  phrases: Phrase[];
};

export const SECTIONS: Section[] = [
  {start: 0, end: 3, kicker: null, phrases: [
    ['Más de 40 años', '40'],
    ['creando ricos momentos.', 'momentos'],
  ]},
  {start: 3, end: 7, kicker: 'EMPRESA B CERTIFICADA', phrases: [
    ['Generamos impacto positivo', 'impacto positivo'],
    ['con cada uno de nuestros productos.', 'productos'],
  ]},
  {start: 7, end: 13, kicker: 'NUESTRO COMPROMISO', phrases: [
    ['Producción responsable,', 'responsable'],
    ['alimentación saludable', 'saludable'],
    ['y bienestar para mejorar', 'bienestar'],
    ['la calidad de vida.', 'calidad de vida'],
  ]},
  {start: 13, end: 18, kicker: 'ORIGEN ARGENTINO', phrases: [
    ['Industria nacional', 'nacional'],
    ['que crece desde Santa Fe', 'Santa Fe'],
    ['al mundo, con propósito,', 'propósito'],
    ['innovación y excelencia.', 'excelencia'],
  ]},
  {start: 18, end: 22, kicker: 'TRADICIÓN Y EVOLUCIÓN', phrases: [
    ['El saber hacer de siempre,', 'saber hacer'],
    ['impulsado por la mejora continua.', 'mejora continua'],
  ]},
  {start: 22, end: 26, kicker: 'NUESTRO EQUIPO', phrases: [
    ['Cientos de personas', 'personas'],
    ['comprometidas con', 'comprometidas'],
    ['hacer las cosas muy bien.', 'muy bien'],
  ]},
  {start: 26, end: 32, kicker: 'TECNOLOGÍA Y CALIDAD CERTIFICADA', phrases: [
    ['Cuatro plantas', 'Cuatro plantas'],
    ['certificadas FSSC 22000', 'FSSC 22000'],
    ['con los más altos estándares.', 'altos estándares'],
  ]},
  {start: 32, end: 36, kicker: 'AMPLIA VARIEDAD', phrases: [
    ['Alimentos', 'Alimentos'],
    ['para cada ocasión.', 'cada ocasión'],
  ]},
  {start: 36, end: 40, kicker: 'LOGÍSTICA PROPIA', phrases: [
    ['Eficiencia y puntualidad', 'puntualidad'],
    ['para llegar frescos', 'frescos'],
    ['a cada destino.', 'destino'],
  ]},
  {start: 40, end: 45, kicker: 'ALCANCE NACIONAL Y EXPORTACIÓN', phrases: [
    ['En todo el país', 'todo el país'],
    ['con marcas propias y blancas,', 'marcas propias'],
    ['y en los mercados', 'mercados'],
    ['más exigentes del mundo.', 'mundo'],
  ]},
  {start: 45, end: 49, kicker: 'ENERGÍA RENOVABLE', phrases: [
    ['Produciendo de manera responsable', 'responsable'],
    ['hacia un futuro más sostenible.', 'sostenible'],
  ]},
  {start: 49, end: 55, kicker: null, phrases: [
    ['Elegimos calidad,', 'calidad'],
    ['compromiso', null],
    ['y trayectoria.', 'trayectoria'],
  ]},
];

// Los tiempos del guion están en segundos del video ORIGINAL (56,97 s).
// 1) El logo inicial corre solo hasta el primer corte (3,4 s): el guion 0–55 s
//    se reparte entre 3,4 s y 55 s del original.
// 2) El video se ralentizó a 80 s: todo se escala por 80 / 56,97.
export const ORIGINAL_DURATION = 56.966667;
export const OUTPUT_DURATION = 80;
const LOGO_END = 3.4;
const SCRIPT_END = 55;
export const toOutput = (t: number) =>
  (LOGO_END + (t * (SCRIPT_END - LOGO_END)) / SCRIPT_END) * (OUTPUT_DURATION / ORIGINAL_DURATION);

export type Caption = {start: number; end: number; text: string; highlight: string | null};

// Reparte el tiempo de cada sección entre sus frases (proporcional al largo + base fija)
export const CAPTIONS: Caption[] = SECTIONS.flatMap((s) => {
  const weights = s.phrases.map(([t]) => t.length + 10);
  const total = weights.reduce((a, b) => a + b, 0);
  const secStart = toOutput(s.start);
  const secLen = toOutput(s.end) - secStart;
  let t = secStart;
  return s.phrases.map(([text, highlight], i) => {
    const start = t;
    t += (secLen * weights[i]) / total;
    return {start, end: t, text, highlight};
  });
});
