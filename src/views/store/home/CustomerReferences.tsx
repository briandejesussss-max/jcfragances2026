'use client';

import { useState } from 'react';
import { Expand } from 'lucide-react';
import { Modal } from '@/views/shared/Modal';
import { SmartImage } from '@/views/shared/SmartImage';

const screenshot = '/fotos/referencias/luis-mario.webp';

export function CustomerReferences() {
  const [open, setOpen] = useState(false);

  return (
    <section id="referencias" aria-labelledby="referencias-titulo" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-6 sm:py-10">
      <figure className="grid items-center gap-6 border-y border-cork py-8 sm:grid-cols-[2fr_3fr] sm:gap-10 lg:gap-16 lg:py-12">
        <button
          type="button"
          aria-label="Ampliar foto y mensaje de Luis Mario"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className="relative aspect-[520/380] w-full cursor-zoom-in overflow-hidden rounded-2xl bg-bark"
        >
          {/* En la vista previa mostramos la zona de la foto del mensaje (desde el píxel 68). */}
          <SmartImage src={screenshot} alt="Los seis perfumes que recibió Luis Mario" fill className="object-cover object-[50%_25%]" />
          <span className="absolute bottom-3 right-3 rounded-full bg-black/65 p-2 text-white">
            <Expand aria-hidden="true" className="size-4" />
          </span>
        </button>
        <figcaption>
          <h2 id="referencias-titulo" className="flex items-center gap-3 text-xl text-ember sm:text-2xl">
            <span aria-hidden="true" className="h-px w-8 bg-ember" />
            Referencias de clientes
          </h2>
          <blockquote className="mt-5 max-w-[35ch] text-[clamp(1.4rem,2.5vw,2.125rem)] leading-[1.32] text-cream [font-family:var(--at-serif)]">
            “Pa agradecer a @Jesús Sánchez por enviarme estas joyas, no duden en hacer tratos con el 🫡”
          </blockquote>
          <p className="mt-5 font-medium text-cream">
            Luis Mario <span className="ml-2 text-sm font-normal text-sand">· WhatsApp</span>
          </p>
          <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className="mt-1 min-h-11 cursor-pointer text-sm text-ember underline underline-offset-4 hover:text-cream">
            Ver mensaje original
          </button>
        </figcaption>
      </figure>
      <Modal open={open} onClose={() => setOpen(false)} title="Mensaje de Luis Mario">
        <SmartImage src={screenshot} alt="Captura de WhatsApp con la foto del pedido y la recomendación de Luis Mario" width={520} height={650} className="mx-auto h-auto w-full rounded-xl" />
      </Modal>
    </section>
  );
}
