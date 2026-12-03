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
    ['con cada uno', 'cada uno'],
    ['de nuestros productos.', 'productos'],
  ]},
  {start: 7, end: 13, kicker: 'NUESTRO COMPROMISO', phrases: [
    ['Producción responsable,', 'responsable'],
    ['alimentación saludable', 'saludable'],
    ['y bienestar', 'bienestar'],
    ['para mejorar', 'mejorar'],
    ['la calidad de vida.', 'calidad de vida'],
  ]},
  {start: 13, end: 18, kicker: 'ORIGEN ARGENTINO', phrases: [
    ['Industria nacional', 'nacional'],
    ['que crece desde Santa Fe', 'Santa Fe'],
    ['al mundo,', 'mundo'],
    ['con propósito,', 'propósito'],
    ['innovación y excelencia.', 'excelencia'],
  ]},
  {start: 18, end: 22, kicker: 'TRADICIÓN Y EVOLUCIÓN', phrases: [
    ['El saber hacer', 'saber hacer'],
    ['de siempre,', 'siempre'],
    ['impulsado por', 'impulsado'],
    ['la mejora continua.', 'mejora continua'],
  ]},
  {start: 22, end: 26, kicker: 'NUESTRO EQUIPO', phrases: [
    ['Cientos de personas', 'personas'],
    ['comprometidas con', 'comprometidas'],
    ['hacer las cosas bien.', 'bien'],
  ]},
  {start: 26, end: 32, kicker: 'TECNOLOGÍA Y CALIDAD CERTIFICADA', phrases: [
    ['Cuatro plantas', 'Cuatro plantas'],
    ['con los más altos estándares', 'altos estándares'],
    ['en alimentación,', 'alimentación'],
    ['certificadas bajo la norma', 'certificadas'],
    ['FSSC 22000', 'FSSC 22000'],
    ['para garantizar seguridad', 'seguridad'],
    ['en cada lote.', 'lote'],
  ]},
  {start: 32, end: 36, kicker: 'AMPLIA VARIEDAD', phrases: [
    ['Un portfolio completo', 'portfolio'],
    ['de panificados y dulces', 'panificados'],
    ['para cada ocasión.', 'ocasión'],
  ]},
  {start: 36, end: 40, kicker: 'LOGÍSTICA PROPIA', phrases: [
    ['Eficiencia y puntualidad', 'puntualidad'],
    ['para llegar frescos', 'frescos'],
    ['a cada destino.', 'destino'],
  ]},
  {start: 40, end: 45, kicker: 'ALCANCE NACIONAL Y EXPORTACIÓN', phrases: [
    ['Presentes en todo el país', 'todo el país'],
    ['con marcas propias y blancas,', 'propias'],
    ['y exportando', 'exportando'],
    ['a los mercados', 'mercados'],
    ['más exigentes del mundo.', 'mundo'],
  ]},
  {start: 45, end: 49, kicker: 'ENERGÍA RENOVABLE', phrases: [
    ['Produciendo de manera responsable', 'responsable'],
    ['hacia un futuro', 'futuro'],
    ['más sostenible.', 'sostenible'],
  ]},
  {start: 49, end: 55, kicker: null, phrases: [
    ['Elegimos calidad,', 'calidad'],
    ['compromiso', null],
    ['y trayectoria.', 'trayectoria'],
  ]},
];

export type Caption = {start: number; end: number; text: string; highlight: string | null};

// Reparte el tiempo de cada sección entre sus frases (proporcional al largo + base fija)
export const CAPTIONS: Caption[] = SECTIONS.flatMap((s) => {
  const weights = s.phrases.map(([t]) => t.length + 10);
  const total = weights.reduce((a, b) => a + b, 0);
  let t = s.start;
  return s.phrases.map(([text, highlight], i) => {
    const start = t;
    t += ((s.end - s.start) * weights[i]) / total;
    return {start, end: t, text, highlight};
  });
});
