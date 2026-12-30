import { useEffect, useMemo, useRef, useState } from 'react';
import { PUBLICOS, valorar, type Contenido, type Partida } from '../motor/index.ts';
import { jugar, type Estrategia } from '../simulador/estrategias.ts';
import { momentos } from './momentos.ts';
import { CAUSA, contar, euros, explicar, hora, NIVEL, NOTA, PUBLICO, veces } from './textos.ts';

type Props = {
  partida: Partida;
  contenido: Contenido;
  otra: () => void;
  repetir: () => void;
  volver: (decisiones: number) => void;
};

/** El mismo martes, jugado de otras maneras y tratando bien a la gente. */
const OTRAS: [Estrategia, string][] = [
  ['aislar_primero', 'Aislar la red y luego preguntar'],
  ['investigar_primero', 'Investigar antes de tocar nada'],
  ['prisas', 'Reiniciar y ver qué pasa'],
];
const recuperado = (p: Partida) => p.registro.find((s) => s.tipo === 'recuperado')?.minuto;

export function Final({ partida, contenido, otra, repetir, volver }: Props) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const [copiado, setCopiado] = useState('');
  useEffect(() => titulo.current?.focus(), []);
  const otras = useMemo(
    () => OTRAS.map(([e, nombre]) => ({ nombre, p: jugar(partida.codigo, e, 'claro') })),
    [partida.codigo],
  );
  const { fin, registro } = partida;
  if (!fin) return null;

  const causa = contenido.causas.find((c) => c.id === fin.causa);
  const cierre = registro.find((s) => ['cierre', 'relevo', 'fin_jornada'].includes(s.tipo));
  const arreglado = registro.find((s) => s.tipo === 'recuperado');
  const creias = partida.causaFijada
    ? CAUSA[partida.causaFijada].toLowerCase()
    : 'no llegaste a decidirlo';

  const notas = valorar(partida, contenido);
  const giros = momentos(partida);
  // Los avisos y los silencios seguidos alargan la lista y no cuentan nada nuevo.
  const contables = registro.filter(
    (s, i) =>
      s.tipo !== 'quiere_hablar' &&
      !(s.tipo === 'silencio' && registro.slice(0, i).some((x) => x.tipo === 'silencio')),
  );

  const resumen = [
    `Un martes cualquiera · ${partida.codigo}`,
    arreglado ? `Servicio recuperado a las ${hora(arreglado.minuto)}` : 'Servicio sin recuperar',
    `Final: ${fin.motivo.replace('_', ' ')} a las ${hora(cierre?.minuto ?? 0)}`,
    `Coste: ${euros(fin.coste.total)}`,
    `Promesas: ${veces(fin.promesas.cumplidas, 'cumplida', 'cumplidas')}, ${veces(fin.promesas.rotas, 'rota', 'rotas')}`,
    ...notas.map((n) => `${NOTA[n.id]}: ${NIVEL[n.nivel].toLowerCase()}`),
    `¿Te atreves con el mismo? ${location.origin}/#${partida.codigo}`,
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
              {euros(fin.coste.servicio)} por no poder trabajar, {euros(fin.coste.alcance)} por el
              daño{fin.coste.otros > 0 && ` y ${euros(fin.coste.otros)} en un pago falso`}
            </small>
          </dd>
        </div>
        <div>
          <dt>Promesas</dt>
          <dd>
            {veces(fin.promesas.cumplidas, 'cumplida', 'cumplidas')} y{' '}
            {veces(fin.promesas.rotas, 'rota', 'rotas')}
          </dd>
        </div>
        {PUBLICOS.map((x) => (
          <div key={x}>
            <dt>Confianza: {PUBLICO[x].toLowerCase()}</dt>
            <dd>{Math.round(fin.confianza[x])} de 100</dd>
          </div>
        ))}
      </dl>

      <h2>Cómo lo has llevado</h2>
      <ul className="notas">
        {notas.map((n) => (
          <li key={n.id} data-nivel={n.nivel}>
            <h3>
              {NOTA[n.id]} <strong>{NIVEL[n.nivel]}</strong>
            </h3>
            <p>{n.hechos.map((h) => explicar(h, contenido)).join(' ')}</p>
          </li>
        ))}
      </ul>

      {giros.length > 0 && (
        <>
          <h2>Donde se torció</h2>
          <ul className="giros">
            {giros.map(({ suceso, cadena, antes }) => (
              <li key={suceso.id}>
                <h3>
                  <time>{hora(suceso.minuto)}</time> {contar(suceso, contenido)}
                </h3>
                {cadena.length > 0 && (
                  <ol>
                    {cadena.map((s) => {
                      const t = contar(s, contenido);
                      return t ? (
                        <li key={s.id}>
                          <time>{hora(s.minuto)}</time> {t}
                        </li>
                      ) : null;
                    })}
                  </ol>
                )}
                {antes !== undefined && (
                  <button onClick={() => volver(antes)}>
                    Volver a las {hora((cadena[0] ?? suceso).minuto)} y decidir otra cosa
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>¿Y si…?</h2>
      <p>Este mismo martes, jugado de otras maneras y contestando a todo el mundo.</p>
      <table>
        <thead>
          <tr>
            <th scope="col">Forma de jugar</th>
            <th scope="col">Pedidos</th>
            <th scope="col">Coste</th>
          </tr>
        </thead>
        <tbody>
          {[{ nombre: 'La tuya', p: partida }, ...otras].map(({ nombre, p }) => {
            const cuando = recuperado(p);
            return (
              <tr key={nombre} data-tuya={p === partida || undefined}>
                <th scope="row">{nombre}</th>
                <td>{cuando === undefined ? 'No vuelven' : hora(cuando)}</td>
                <td>{euros(p.fin?.coste.total ?? 0)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="fila">
        <button className="principal" onClick={otra}>
          Otro martes
        </button>
        <button onClick={repetir}>Repetir este martes</button>
        <button onClick={() => void copiar()}>Copiar resumen</button>
      </div>
      <p role="status">{copiado}</p>
      <pre className="copia">{resumen}</pre>
      <h2>Lo que pasó de verdad</h2>
      <p>Lo marcado ocurrió sin que lo vieras.</p>
      <ol className="registro">
        {contables.map((s) => {
          const t = contar(s, contenido);
          return t ? (
            <li key={s.id} data-oculto={!s.visible || undefined}>
              <time>{hora(s.minuto)}</time> {t}
              {!s.visible && <span className="etiqueta">No lo viste</span>}
            </li>
          ) : null;
        })}
      </ol>

      <p className="nota">Las cifras son inventadas, como la empresa.</p>
    </main>
  );
}
