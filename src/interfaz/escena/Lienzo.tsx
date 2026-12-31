import { useEffect, useRef } from 'react';
import type { PersonaId } from '../../motor/index.ts';
import { ASPECTO, LADO_RETRATO, retrato } from './figuras.ts';
import { ALTO, ANCHO, dibujar, quienHay, type Escena } from './oficina.ts';
import type { Pincel } from './pincel.ts';

const FOTOGRAMA = 180;

/** Dibuja a pasos, como un dibujo animado. Con movimiento reducido se queda en una imagen fija. */
function useAnimacion(pintar: (d: Pincel, f: number) => void) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const ultimo = useRef(pintar);
  const cuadro = useRef(1);
  useEffect(() => {
    ultimo.current = pintar;
    const d = lienzo.current?.getContext('2d');
    if (d) pintar(d, cuadro.current);
  });
  useEffect(() => {
    const d = lienzo.current?.getContext('2d');
    if (!d) return;
    const quieto = matchMedia('(prefers-reduced-motion: reduce)');
    const reloj = setInterval(() => {
      if (quieto.matches || document.hidden) return;
      cuadro.current++;
      ultimo.current(d, cuadro.current);
    }, FOTOGRAMA);
    return () => clearInterval(reloj);
  }, []);
  return lienzo;
}

/** La oficina. Tocar a quien espera es un atajo: el botón de siempre está debajo. */
export function OficinaDibujada({
  escena,
  tocar,
}: {
  escena: Escena;
  tocar?: (id: PersonaId) => void;
}) {
  const lienzo = useAnimacion((d, f) => dibujar(d, escena, f));
  return (
    <canvas
      ref={lienzo}
      className="escena"
      width={ANCHO}
      height={ALTO}
      aria-hidden="true"
      data-avisos={escena.esperan.length || undefined}
      onClick={(e) => {
        const caja = e.currentTarget.getBoundingClientRect();
        const id = quienHay(
          ((e.clientX - caja.left) / caja.width) * ANCHO,
          ((e.clientY - caja.top) / caja.height) * ALTO,
        );
        if (id && escena.esperan.includes(id)) tocar?.(id);
      }}
    />
  );
}

/** Quien habla mueve la boca un par de segundos y luego espera. */
export function Retrato({ persona, callado = false }: { persona: PersonaId; callado?: boolean }) {
  const inicio = useRef<number>(undefined);
  const lienzo = useAnimacion((d, f) => {
    inicio.current ??= f;
    const aspecto = ASPECTO[persona];
    if (aspecto) retrato(d, aspecto, f, !callado && f - inicio.current < 14);
  });
  return (
    <canvas
      ref={lienzo}
      className="retrato"
      width={LADO_RETRATO}
      height={LADO_RETRATO}
      aria-hidden="true"
    />
  );
}
