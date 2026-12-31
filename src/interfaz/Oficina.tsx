import { useEffect, useRef, useState } from 'react';
import {
  CAUSAS,
  PUBLICOS,
  type Contenido,
  type Decision,
  type Opcion,
  type PersonaId,
  type Vista,
} from '../motor/index.ts';
import { OficinaDibujada, Retrato } from './escena/Lienzo.tsx';
import { aconsejar } from './consejos.ts';
import { escenaDe } from './escena/oficina.ts';
import { Ayuda } from './Guia.tsx';
import { ANIMO, CAUSA, contar, hora, MOTIVO, PUBLICO, TIPO } from './textos.ts';

type Props = {
  vista: Vista;
  opciones: Opcion[];
  contenido: Contenido;
  leidos: number;
  decidir: (d: Decision) => void;
  pistas: boolean;
  ponerPistas: (si: boolean) => void;
};

export function Oficina({
  vista,
  opciones,
  contenido,
  leidos,
  decidir,
  pistas,
  ponerPistas,
}: Props) {
  const [hablando, setHablando] = useState<string>();
  const [encargando, setEncargando] = useState<PersonaId>();
  const [cerrando, setCerrando] = useState(false);
  const [ayuda, setAyuda] = useState(false);
  const consejo = pistas ? aconsejar(vista, opciones, contenido) : undefined;
  const aqui = (donde: string) => consejo?.donde === donde || undefined;
  const novedades = useRef<HTMLHeadingElement>(null);
  const pasos = vista.registro.length;

  // Tras cada decisión, el foco vuelve a lo que acaba de pasar.
  const primera = useRef(true);
  useEffect(() => {
    if (primera.current) primera.current = false;
    else novedades.current?.focus();
  }, [pasos, vista.minuto]);

  const hacer = (d: Decision) => {
    setHablando(undefined);
    setEncargando(undefined);
    setCerrando(false);
    decidir(d);
  };

  const charlas = [
    ...new Set(
      opciones.flatMap((o) => (o.decision.tipo === 'hablar' ? [o.decision.conversacion] : [])),
    ),
  ];
  const esperan = charlas.filter((id) => vista.pendientes.some((x) => x.conversacion === id));
  const propias = charlas.filter((id) => !esperan.includes(id));
  const conv = contenido.conversaciones.find((c) => c.id === hablando && charlas.includes(c.id));
  const nombre = (id: PersonaId) => contenido.personas.find((p) => p.id === id)?.nombre ?? id;
  const ocupado = opciones.some((o) => o.decision.tipo === 'hablar' && !o.disponible);
  const con = (id: string) => contenido.conversaciones.find((c) => c.id === id)?.con;
  const escena = escenaDe(
    vista,
    esperan.flatMap((id) => con(id) ?? []),
  );
  const nuevas = vista.registro.slice(leidos).flatMap((s) => contar(s, contenido) ?? []);
  const promesas = vista.promesas.filter((x) => x.cumplida === undefined);

  return (
    <div className="oficina">
      <header className="barra">
        <h1 className="oculto">Un martes cualquiera</h1>
        <p className="hora" aria-label={`Son las ${hora(vista.minuto)}`}>
          {hora(vista.minuto)}
        </p>
        <dl>
          <div>
            <dt>Pedidos</dt>
            <dd>{vista.servicio} %</dd>
          </div>
          {PUBLICOS.map((x) => (
            <div key={x} data-animo={vista.animo[x]}>
              <dt>{PUBLICO[x]}</dt>
              <dd>{ANIMO[vista.animo[x]]}</dd>
            </div>
          ))}
        </dl>
        <div className="fila mandos">
          <button className="ayuda" onClick={() => setAyuda(true)}>
            Ayuda
          </button>
          <button
            className="principal"
            data-aqui={aqui('adelante')}
            onClick={() => hacer({ tipo: 'adelante' })}
          >
            Adelante
          </button>
        </div>
      </header>

      <main className="cuerpo">
        <OficinaDibujada
          escena={escena}
          tocar={(persona) => {
            if (!ocupado) setHablando(esperan.find((id) => con(id) === persona));
          }}
        />
        <section className="novedades" aria-labelledby="t-novedades">
          <h2 id="t-novedades" ref={novedades} tabIndex={-1}>
            {leidos === 0 ? 'Empieza el día' : 'Acaba de pasar'}
          </h2>
          <ul aria-live="polite">
            {nuevas.length ? nuevas.map((t, i) => <li key={i}>{t}</li>) : <li>Nada nuevo.</li>}
          </ul>
          {consejo && (
            <div className="pista">
              <h3>Qué puedes hacer ahora</h3>
              <p>
                <strong>{consejo.que}</strong> {consejo.porque}
              </p>
              <button className="enlace" onClick={() => ponerPistas(false)}>
                Quitar las pistas
              </button>
            </div>
          )}
        </section>

        <section aria-labelledby="t-hablar" data-aqui={aqui('hablar')}>
          <h2 id="t-hablar">Conversaciones</h2>
          {conv ? (
            <div className="charla">
              <Retrato key={conv.id} persona={conv.con} />
              <blockquote>
                <p>
                  <strong>{nombre(conv.con)}:</strong> {conv.texto}
                </p>
              </blockquote>
              <ul className="respuestas">
                {conv.respuestas.map((r, respuesta) => (
                  <li key={r.texto}>
                    <button
                      disabled={ocupado}
                      onClick={() => hacer({ tipo: 'hablar', conversacion: conv.id, respuesta })}
                    >
                      <span>{r.texto}</span> <small>{r.minutos} min</small>
                    </button>
                  </li>
                ))}
              </ul>
              <button className="enlace" onClick={() => setHablando(undefined)}>
                Ahora no
              </button>
            </div>
          ) : (
            <>
              {ocupado && (
                <p className="nota">Estás ayudando a alguien. Hasta que acabe, no puedes hablar.</p>
              )}
              {!charlas.length && <p className="nota">Nadie quiere hablar contigo. Disfrútalo.</p>}
              <ul className="lista">
                {esperan.map((id) => {
                  const c = contenido.conversaciones.find((x) => x.id === id);
                  if (!c) return null;
                  return (
                    <li key={id}>
                      <button className="aviso" onClick={() => setHablando(id)} disabled={ocupado}>
                        <span>{nombre(c.con)} quiere hablar contigo</span>
                      </button>
                    </li>
                  );
                })}
                {propias.map((id) => (
                  <li key={id}>
                    <button onClick={() => setHablando(id)} disabled={ocupado}>
                      Dar noticias a {PROPIAS[id] ?? 'alguien'}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {promesas.length > 0 && (
            <p className="nota">
              Has prometido:{' '}
              {promesas
                .map(
                  (x) =>
                    `${x.que === 'noticias' ? 'noticias' : 'que estará arreglado'} a ${PUBLICO[x.a].toLowerCase()} antes de las ${hora(x.vence)}`,
                )
                .join('; ')}
              .
            </p>
          )}
        </section>

        <section aria-labelledby="t-equipo" data-aqui={aqui('equipo')}>
          <h2 id="t-equipo">Equipo</h2>
          {contenido.personas
            .filter((x) => x.tareas)
            .map((x) => {
              const estado = vista.equipo[x.id];
              const tarea = estado?.tarea;
              const accion = contenido.acciones.find((a) => a.id === tarea?.accion);
              const puede = (tipo: 'ayudar' | 'cancelar') =>
                opciones.some(
                  (o) => o.disponible && o.decision.tipo === tipo && o.decision.persona === x.id,
                );
              return (
                <article key={x.id} className="persona" aria-label={x.nombre}>
                  <h3>
                    {x.nombre} <small>{x.puesto}</small>
                  </h3>
                  <p>
                    {tarea && accion ? `${accion.nombre}, hasta las ${hora(tarea.hasta)}` : 'Libre'}
                    {(estado?.cansancio ?? 0) > 60 && ' · con cara de cansancio'}
                  </p>
                  {tarea ? (
                    <div className="fila">
                      {puede('ayudar') && (
                        <button onClick={() => hacer({ tipo: 'ayudar', persona: x.id })}>
                          Ayudar
                        </button>
                      )}
                      <button onClick={() => hacer({ tipo: 'cancelar', persona: x.id })}>
                        Que lo deje
                      </button>
                    </div>
                  ) : (
                    <button
                      aria-expanded={encargando === x.id}
                      onClick={() => setEncargando(encargando === x.id ? undefined : x.id)}
                    >
                      Encargar algo a {x.nombre}
                    </button>
                  )}
                  {encargando === x.id && !tarea && (
                    <Encargos
                      persona={x.id}
                      opciones={opciones}
                      contenido={contenido}
                      hacer={hacer}
                      sugerida={consejo?.decision}
                    />
                  )}
                </article>
              );
            })}
        </section>

        <Pizarra vista={vista} contenido={contenido} hacer={hacer} aqui={aqui('pizarra')} />

        <section aria-labelledby="t-cerrar" data-aqui={aqui('cerrar')}>
          <h2 id="t-cerrar">Cerrar el incidente</h2>
          {cerrando ? (
            <>
              <p>
                {vista.recuperado
                  ? 'El servicio funciona. ¿Lo das por cerrado?'
                  : 'El servicio sigue sin funcionar. Si cierras ahora, el resto del día también cuenta.'}
              </p>
              <div className="fila">
                <button className="principal" onClick={() => hacer({ tipo: 'cerrar' })}>
                  Sí, cerrar
                </button>
                <button onClick={() => setCerrando(false)}>Todavía no</button>
              </div>
            </>
          ) : (
            <button onClick={() => setCerrando(true)}>Dar el incidente por cerrado</button>
          )}
        </section>

        <details>
          <summary>Todo lo que ha pasado</summary>
          <ol className="registro">
            {vista.registro.map((s) => {
              const t = contar(s, contenido);
              return t ? (
                <li key={s.id}>
                  <time>{hora(s.minuto)}</time> {t}
                </li>
              ) : null;
            })}
          </ol>
        </details>
      </main>
      {ayuda && (
        <Ayuda
          contenido={contenido}
          pistas={pistas}
          cambiarPistas={() => ponerPistas(!pistas)}
          cerrar={() => setAyuda(false)}
        />
      )}
    </div>
  );
}

const PROPIAS: Record<string, string> = {
  'direccion.noticias': 'dirección',
  'plantilla.noticias': 'la plantilla',
  'clientes.noticias': 'los clientes',
};

function Encargos({
  persona,
  opciones,
  contenido,
  hacer,
  sugerida,
}: {
  persona: PersonaId;
  opciones: Opcion[];
  contenido: Contenido;
  hacer: (d: Decision) => void;
  sugerida: Decision | undefined;
}) {
  const es = (accion: string) =>
    (sugerida?.tipo === 'asignar' && sugerida.persona === persona && sugerida.accion === accion) ||
    undefined;
  // Se empieza por investigar; si la pista apunta a otro grupo, se abre ese.
  const { accion: idea } = sugerida?.tipo === 'asignar' ? sugerida : { accion: undefined };
  const abierto = contenido.acciones.find((a) => a.id === idea)?.tipo ?? 'investigar';
  return (
    <div className="encargos">
      {(['investigar', 'contener', 'recuperar'] as const).map((tipo) => (
        <details key={tipo} open={tipo === abierto}>
          <summary>{TIPO[tipo]}</summary>
          <ul className="lista">
            {opciones.map((o) => {
              if (o.decision.tipo !== 'asignar' || o.decision.persona !== persona) return null;
              const { accion: id } = o.decision;
              const accion = contenido.acciones.find((a) => a.id === id);
              if (accion?.tipo !== tipo) return null;
              return (
                <li key={id}>
                  <button
                    disabled={!o.disponible}
                    data-aqui={es(id)}
                    onClick={() => hacer(o.decision)}
                  >
                    <span>
                      {accion.nombre}
                      <em>{accion.para}</em>
                    </span>{' '}
                    <small>{o.motivo ? MOTIVO[o.motivo] : `${o.minutos}\u00a0min`}</small>
                  </button>
                </li>
              );
            })}
          </ul>
        </details>
      ))}
    </div>
  );
}

const ESTADO_PISTA = {
  hallada: 'Encontrado',
  descartada: 'Descartado',
  perdida: 'Perdido',
  rumor: 'Rumor',
} as const;

function Pizarra({
  vista,
  contenido,
  hacer,
  aqui,
}: {
  aqui: true | undefined;
  vista: Vista;
  contenido: Contenido;
  hacer: (d: Decision) => void;
}) {
  const comprobadas = vista.pizarra.some(
    (e) => e.estado === 'hallada' || e.estado === 'descartada',
  );
  return (
    <section aria-labelledby="t-pizarra" data-aqui={aqui}>
      <h2 id="t-pizarra">Pizarra</h2>
      {vista.pizarra.length ? (
        <ul className="pistas">
          {vista.pizarra.map((e) => (
            <li key={e.pista} data-estado={e.estado}>
              <strong>{ESTADO_PISTA[e.estado]}:</strong>{' '}
              {contenido.pistas.find((p) => p.id === e.pista)?.nombre}
            </li>
          ))}
        </ul>
      ) : (
        <p className="nota">Vacía. Encarga a alguien que investigue.</p>
      )}
      <h3>¿Qué crees que es?</h3>
      <p className="nota">
        {comprobadas
          ? 'Cada pista cambia lo que encaja. Marca tu sospecha: puedes cambiarla cuando quieras.'
          : 'Aún no hay pistas. Cuando las haya, verás qué causa encaja mejor.'}
      </p>
      {comprobadas && (
        <ul className="causas">
          {CAUSAS.map((causa) => {
            const tanto = Math.round(vista.certeza[causa] * 100);
            const fijada = vista.causaFijada === causa;
            return (
              <li key={causa}>
                <button
                  aria-pressed={fijada}
                  onClick={() => !fijada && hacer({ tipo: 'fijar_causa', causa })}
                >
                  <span>
                    {CAUSA[causa]}
                    <em>{contenido.causas.find((c) => c.id === causa)?.que_es}</em>
                  </span>{' '}
                  <small>encaja un {tanto} %</small>
                </button>
                <progress value={tanto} max={100} aria-hidden="true" />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
