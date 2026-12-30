import { useEffect, useRef, useState } from 'react';
import { PUBLICOS, type Contenido, type Partida } from '../motor/index.ts';
import { CAUSA, contar, euros, hora, PUBLICO } from './textos.ts';

type Props = { partida: Partida; contenido: Contenido; otra: () => void; repetir: () => void };

export function Final({ partida, contenido, otra, repetir }: Props) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const [copiado, setCopiado] = useState('');
  useEffect(() => titulo.current?.focus(), []);
  const { fin, registro } = partida;
  if (!fin) return null;

  const causa = contenido.causas.find((c) => c.id === fin.causa);
  const cierre = registro.find((s) => ['cierre', 'relevo', 'fin_jornada'].includes(s.tipo));
  const arreglado = registro.find((s) => s.tipo === 'recuperado');
  const creias = partida.causaFijada
    ? CAUSA[partida.causaFijada].toLowerCase()
    : 'no llegaste a decidirlo';

  const resumen = [
    `Un martes cualquiera · ${partida.codigo}`,
    arreglado ? `Servicio recuperado a las ${hora(arreglado.minuto)}` : 'Servicio sin recuperar',
    `Final: ${fin.motivo.replace('_', ' ')} a las ${hora(cierre?.minuto ?? 0)}`,
    `Coste: ${euros(fin.coste.total)}`,
    `Promesas: ${fin.promesas.cumplidas} cumplidas, ${fin.promesas.rotas} rotas`,
    `Decisiones: ${partida.decisiones.length}`,
  ].join('\n');
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(resumen);
      setCopiado('Copiado.');
    } catch {
      setCopiado('No se ha podido copiar. Selecciona el texto de abajo.');
    }
  };

  return (
    <main className="final">
      <h1 ref={titulo} tabIndex={-1}>
        El miércoles
      </h1>
      <p className="entrada">
        {fin.recuperado ? causa?.finales.recuperado : causa?.finales.sin_recuperar}
      </p>
      {fin.motivo === 'relevo' && (
        <p>
          Dirección puso a otra persona al mando. No por el fallo, sino por enterarse tarde de todo.
        </p>
      )}

      <dl className="resumen">
        <div>
          <dt>Era</dt>
          <dd>{CAUSA[fin.causa]}</dd>
        </div>
        <div>
          <dt>Creías que era</dt>
          <dd>{fin.acertada ? 'Eso mismo' : creias.charAt(0).toUpperCase() + creias.slice(1)}</dd>
        </div>
        <div>
          <dt>Coste</dt>
          <dd>
            {euros(fin.coste.total)}
            <small>
              {euros(fin.coste.servicio)} por no poder trabajar y {euros(fin.coste.alcance)} por el
              daño
            </small>
          </dd>
        </div>
        <div>
          <dt>Promesas</dt>
          <dd>
            {fin.promesas.cumplidas} cumplidas y {fin.promesas.rotas} rotas
          </dd>
        </div>
        {PUBLICOS.map((x) => (
          <div key={x}>
            <dt>Confianza: {PUBLICO[x].toLowerCase()}</dt>
            <dd>{Math.round(fin.confianza[x])} de 100</dd>
          </div>
        ))}
      </dl>

      <h2>Lo que pasó de verdad</h2>
      <p>Lo marcado ocurrió sin que lo vieras.</p>
      <ol className="registro">
        {registro.map((s) => {
          const t = contar(s, contenido);
          return t ? (
            <li key={s.id} data-oculto={!s.visible || undefined}>
              <time>{hora(s.minuto)}</time> {t}
              {!s.visible && <span className="etiqueta">No lo viste</span>}
            </li>
          ) : null;
        })}
      </ol>

      <div className="fila">
        <button className="principal" onClick={otra}>
          Otro martes
        </button>
        <button onClick={repetir}>Repetir este martes</button>
        <button onClick={() => void copiar()}>Copiar resumen</button>
      </div>
      <p role="status">{copiado}</p>
      <pre className="copia">{resumen}</pre>
      <p className="nota">Las cifras son inventadas, como la empresa.</p>
    </main>
  );
}
