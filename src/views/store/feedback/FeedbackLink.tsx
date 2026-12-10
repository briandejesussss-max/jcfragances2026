'use client';

import { MessageSquareHeart } from 'lucide-react';
import { openSiteFeedback } from './SiteFeedback';

/** Enlace del pie de página para abrir "¿Qué te parece la página?". */
export function FeedbackLink() {
  return (
    <button type="button" onClick={openSiteFeedback} className="flex items-center gap-2 text-left hover:text-ember">
      <MessageSquareHeart className="size-4" /> Opina sobre la página
    </button>
  );
}
