import { useEffect, useRef } from 'react';
import type { Contenido } from '../motor/index.ts';
import { Retrato } from './escena/Lienzo.tsx';
import { CAUSA, hora } from './textos.ts';

/** Lo imprescindible antes de entrar. Cabe en una pantalla y no da soluciones. */
export function Presentacion({
  contenido,
  entrar,
  salir,
}: {
  contenido: Contenido;
  entrar: (conPistas: boolean) => void;
  salir: () => void;
}) {
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    scrollTo(0, 0);
    titulo.current?.focus({ preventScroll: true });
  }, []);
  const { inicio, fin } = contenido.ajustes;
  return (
    <main className="guia">
      <h1 ref={titulo} tabIndex={-1}>
        Antes de entrar
      </h1>
      <p className="entrada">
        Son las {hora(inicio)}. En almacén no se abren los pedidos y nadie sabe por qué. Tú diriges
        la tecnología: no arreglas nada con tus manos, <strong>decides quién hace qué</strong> y das
        la cara. Tienes hasta las {hora(fin)}.
      </p>

      <h2>Qué tienes que conseguir</h2>
      <Pasos />

      <h2>Cómo se juega</h2>
      <Turno />

      <h2>Con quién cuentas</h2>
      <Gente contenido={contenido} />

      <div className="fila entrar">
        <button className="principal" onClick={() => entrar(true)}>
          Entrar con pistas
        </button>
        <button onClick={() => entrar(false)}>Entrar sin pistas</button>
        <button className="enlace" onClick={salir}>
          Volver
        </button>
      </div>
      <p className="nota">
        Con pistas, el juego te dice en cada momento qué puedes hacer y por qué. Puedes quitarlas o
        volver a ponerlas cuando quieras.
      </p>
    </main>
  );
}

const Pasos = () => (
  <ol className="pasos">
    <li>
      <h3>Averiguar qué pasa</h3>
      <p>Puede ser un ataque, un despiste o un proveedor. El primer síntoma es siempre el mismo.</p>
    </li>
    <li>
      <h3>Pararlo</h3>
      <p>Si algo va a más, hay que frenarlo antes de arreglar. Si no, vuelve.</p>
    </li>
    <li>
      <h3>Arreglarlo</h3>
      <p>Que los pedidos se abran otra vez. Cada causa tiene su arreglo.</p>
    </li>
    <li>
      <h3>Contarlo</h3>
      <p>Mientras tanto, la gente pregunta. Callar también tiene consecuencias.</p>
    </li>
  </ol>
);

const Turno = () => (
  <ol className="turno">
    <li>
      <strong>Encarga tareas</strong> a Lola y a Iker. Cada uno hace una cosa a la vez, y pueden
      trabajar los dos al mismo tiempo.
    </li>
    <li>
      <strong>Contesta</strong> a quien quiera hablar contigo. Cada respuesta gasta minutos.
    </li>
    <li>
      <strong>Pulsa «Adelante».</strong> El reloj no corre solo: salta hasta lo siguiente que
      ocurra.
    </li>
    <li>
      <strong>Mira la pizarra.</strong> Ahí se apuntan las pistas y qué causa encaja mejor.
    </li>
  </ol>
);

const Gente = ({ contenido }: { contenido: Contenido }) => (
  <ul className="gente">
    {contenido.personas.map((p) => (
      <li key={p.id}>
        <Retrato persona={p.id} callado />
        <div>
          <h3>
            {p.nombre} <small>{p.puesto}</small>
          </h3>
          <p>{p.rol}</p>
        </div>
      </li>
    ))}
  </ul>
);

/** La guía completa, a un toque durante la partida. */
export function Ayuda({
  contenido,
  pistas,
  cambiarPistas,
  cerrar,
}: {
  contenido: Contenido;
  pistas: boolean;
  cambiarPistas: () => void;
  cerrar: () => void;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => dialogo.current?.showModal(), []);
  return (
    <dialog ref={dialogo} className="guia" aria-labelledby="t-ayuda" onClose={cerrar}>
      <div className="fila titulo">
        <h2 id="t-ayuda">Cómo se juega</h2>
        <button autoFocus onClick={() => dialogo.current?.close()}>
          Cerrar
        </button>
      </div>
      <p>
        El reloj está parado mientras lees.{' '}
        <button className="enlace" onClick={cambiarPistas}>
          {pistas ? 'Quitar las pistas' : 'Ponme pistas'}
        </button>
      </p>

      <h3>Tu objetivo</h3>
      <Pasos />
      <h3>Un turno</h3>
      <Turno />

      <h3>Qué significa lo de arriba</h3>
      <dl>
        <div>
          <dt>Pedidos</dt>
          <dd>Cuánto trabajo sale adelante. Por debajo del 100 %, cada hora cuesta dinero.</dd>
        </div>
        <div>
          <dt>Dirección, plantilla y clientes</dt>
          <dd>
            Cómo están contigo: bien, regular o mal. Mejora si informas y cumples. Si dirección se
            harta, pone a otra persona al mando y se acaba la partida.
          </dd>
        </div>
      </dl>

      <h3>Qué puede estar pasando</h3>
      <dl>
        {contenido.causas.map((c) => (
          <div key={c.id}>
            <dt>{CAUSA[c.id]}</dt>
            <dd>{c.que_es}</dd>
          </div>
        ))}
      </dl>

      <h3>Consejos</h3>
      <ul className="consejos">
        <li>Reiniciar borra pruebas. Si dudas, copia las pruebas antes.</li>
        <li>No encontrar una pista también informa: descarta causas.</li>
        <li>Un rumor no cuenta hasta que alguien lo comprueba.</li>
        <li>
          Una promesa tiene hora. Prometer noticias es más fácil de cumplir que prometer un arreglo.
        </li>
        <li>Si alguien va lento, ayúdale: tardará menos, pero tú no podrás hablar con nadie.</li>
        <li>Si te equivocas, no pasa nada. Al final puedes volver al momento en que se torció.</li>
      </ul>
    </dialog>
  );
}
