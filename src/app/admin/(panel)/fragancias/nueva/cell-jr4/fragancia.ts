import type { Fragrance, PyramidNote } from '@/models/types';

const fotos = 'https://jcfragances2026.vercel.app/fotos';
const nota = (t: string, archivo: string, e: string): PyramidNote => ({
  t,
  e,
  img: `${fotos}/notas/cell-jr4-${archivo}.webp`,
});

// El panel genera el id y el texto de las notas al guardar.
export const cellJr4: Fragrance = {
  id: '',
  brand: 'Pisello Parfum',
  name: 'Cell Jr 4 -50ml',
  concentration: 'Extrait de Parfum',
  gender: 'Unisex',
  image: `${fotos}/cell-jr4.webp`,
  bgImage: `${fotos}/cell-jr4-fondo.jpg`,
  comingSoon: false,
  prices: {
    '3ml': { price: 190, inStock: true },
    '5ml': { price: 290, inStock: true },
    '10ml': { price: 550, inStock: true },
    bottle: { price: 1500, type: 'linea', inStock: true, onDemand: false },
  },
  pyramid: {
    top: [
      nota('Plátano verde', 'platano-verde', '🍌'),
      nota('bergamota', 'bergamota', '🍋'),
      nota('piña', 'pina', '🍍'),
      nota('durazno (melocotón)', 'durazno', '🍑'),
      nota('melón', 'melon', '🍈'),
      nota('pera', 'pera', '🍐'),
      nota('lima (limón verde)', 'lima', '🍋‍🟩'),
    ],
    mid: [
      nota('azucena', 'azucena', '🌼'),
      nota('plátano', 'platano', '🍌'),
      nota('Maracuyá', 'maracuya', '🥭'),
      nota('frambuesa', 'frambuesa', '🍓'),
      nota('naranja', 'naranja', '🍊'),
    ],
    base: [
      nota('sándalo', 'sandalo', '🪵'),
      nota('ámbar', 'ambar', '🟠'),
      nota('almizcle blanco', 'almizcle-blanco', '🤍'),
      nota('vainilla', 'vainilla', '🌼'),
    ],
  },
  profile: {
    audiencia: 'Unisex',
    duracion: 'Por evaluar',
    estela: 'por evaluar',
    rating: '—',
    clima: 'Primavera y verano',
    ocasion: 'Día, Salidas casuales',
    fuertes: 'El plátano verde y la piña abren con un toque ácido de lima.\nLa azucena y el plátano maduro dan paso a un fondo cremoso de sándalo y vainilla.',
    considerar: 'Si prefieres los cítricos secos, prueba primero un decant. El plátano y la vainilla le dan un carácter dulce.',
  },
};
