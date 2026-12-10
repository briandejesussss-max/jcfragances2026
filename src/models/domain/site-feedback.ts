/** Reglas compartidas de las opiniones sobre la página. */

export const SITE_FEEDBACK_COMMENT_MAX = 1000;

/** Respuestas rápidas: se tocan en lugar de escribir. */
export const SITE_FEEDBACK_TAGS = [
  'Fácil de usar',
  'Me gusta el diseño',
  'Buenos precios',
  'Encontré lo que buscaba',
  'Buena información',
  'Algo no funcionó',
  'Me costó encontrar algo',
] as const;

export const SITE_FEEDBACK_WORDS = ['', 'No me gustó', 'Regular', 'Bien', 'Muy bien', '¡Me encantó!'];

export function siteFeedbackErrorMessage(raw: string): string {
  if (raw.includes('sin links')) return 'Por seguridad no se permiten enlaces en el comentario.';
  if (raw.includes('limite')) return 'Recibimos muchas opiniones en este momento. Intenta en un rato.';
  if (raw.includes('calificacion')) return 'Elige de 1 a 5 estrellas.';
  if (raw.includes('comentario largo')) return `El comentario puede tener hasta ${SITE_FEEDBACK_COMMENT_MAX} caracteres.`;
  return 'No se pudo enviar tu opinión. Intenta de nuevo.';
}
