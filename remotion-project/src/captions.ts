// Frases cortas (2–4 palabras) con su palabra clave resaltada.
// start/end en segundos. `highlight` debe coincidir con una palabra de `text`
// (sin signos de puntuación). Si es null, se resalta la frase completa.
export type Caption = {
  start: number;
  end: number;
  text: string;
  highlight: string | null;
};

export const CAPTIONS: Caption[] = [
  // 0:00 – 0:05 | LA CUMBRE
  {start: 0.0, end: 1.6, text: 'LA CUMBRE', highlight: null},
  {start: 1.6, end: 3.3, text: 'Más de 40 años', highlight: '40'},
  {start: 3.3, end: 5.0, text: 'creando ricos momentos.', highlight: 'momentos'},
  // 0:05 – 0:10 | EMPRESA B
  {start: 5.0, end: 6.5, text: 'EMPRESA B', highlight: null},
  {start: 6.5, end: 8.2, text: 'Eligiendo una forma', highlight: 'Eligiendo'},
  {start: 8.2, end: 10.0, text: 'diferente de hacer negocios', highlight: 'diferente'},
  // 0:10 – 0:15 | IMPACTO POSITIVO
  {start: 10.0, end: 11.4, text: 'IMPACTO POSITIVO', highlight: 'POSITIVO'},
  {start: 11.4, end: 12.6, text: 'Con propósito, innovación', highlight: 'propósito'},
  {start: 12.6, end: 13.7, text: 'y excelencia', highlight: 'excelencia'},
  {start: 13.7, end: 15.0, text: 'en cada producto.', highlight: 'producto'},
  // 0:15 – 0:20 | DISTRIBUCIÓN NACIONAL
  {start: 15.0, end: 16.4, text: 'DISTRIBUCIÓN NACIONAL', highlight: 'NACIONAL'},
  {start: 16.4, end: 17.3, text: 'Presentes en todo', highlight: 'todo'},
  {start: 17.3, end: 18.1, text: 'el país,', highlight: 'país'},
  {start: 18.1, end: 19.1, text: 'con marcas propias', highlight: 'propias'},
  {start: 19.1, end: 20.0, text: 'y marcas blancas.', highlight: 'blancas'},
  // 0:20 – 0:25 | EXPORTACIÓN
  {start: 20.0, end: 21.4, text: 'EXPORTACIÓN', highlight: null},
  {start: 21.4, end: 22.6, text: 'Llevando nuestra calidad', highlight: 'calidad'},
  {start: 22.6, end: 23.7, text: 'a los mercados', highlight: 'mercados'},
  {start: 23.7, end: 25.0, text: 'más exigentes del mundo.', highlight: 'mundo'},
  // 0:25 – 0:30 | ENERGÍA RENOVABLE
  {start: 25.0, end: 26.4, text: 'ENERGÍA RENOVABLE', highlight: 'RENOVABLE'},
  {start: 26.4, end: 28.2, text: 'Produciendo de manera responsable', highlight: 'responsable'},
  {start: 28.2, end: 30.0, text: 'hacia un futuro sostenible.', highlight: 'sostenible'},
  // 0:30 – 0:38 | CIERRE B2B Y LLAMADO A LA ACCIÓN
  {start: 30.0, end: 32.6, text: 'Elegimos calidad,', highlight: 'calidad'},
  {start: 32.6, end: 35.2, text: 'compromiso', highlight: null},
  {start: 35.2, end: 38.0, text: 'y trayectoria.', highlight: 'trayectoria'},
];
