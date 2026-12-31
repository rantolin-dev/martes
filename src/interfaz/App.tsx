import { useState } from 'react';
import { contenido } from '../contenido/index.ts';
import {
  codigoDe,
  crearMotor,
  leerCodigo,
  TOTAL_CODIGOS,
  type Decision,
  type Partida,
} from '../motor/index.ts';
import { Final } from './Final.tsx';
import { Presentacion } from './Guia.tsx';
import { borrar, guardar, quierePistas, recordarPistas, recuperar } from './guardado.ts';
import { Oficina } from './Oficina.tsx';
import { OficinaDibujada } from './escena/Lienzo.tsx';
import { hora } from './textos.ts';

const motor = crearMotor(contenido);
const alAzar = () =>
  codigoDe(crypto.getRandomValues(new Uint32Array(1))[0] ?? 0, contenido.version);
if (TOTAL_CODIGOS > 2 ** 32) throw new Error('El azar inicial no cubre todos los códigos');

export function App() {
  const [guardada, setGuardada] = useState(() => recuperar(motor));
  const [partida, setPartida] = useState<Partida>();
  /** Cuántos sucesos visibles había antes de la última decisión: lo demás es novedad. */
  const [leidos, setLeidos] = useState(0);

  /** El martes elegido, mientras se explica cómo se juega. */
  const [porEmpezar, setPorEmpezar] = useState<string>();
  const [pistas, setPistas] = useState(quierePistas);
  const ponerPistas = (si: boolean) => {
    recordarPistas(si);
    setPistas(si);
  };

  const empezar = (codigo: string) => {
    setPorEmpezar(undefined);
    scrollTo(0, 0);
    const p = motor.crearPartida(codigo, 'con_cafe');
    guardar(p);
    setLeidos(0);
    setPartida(p);
  };
  const decidir = (d: Decision) => {
    if (!partida) return;
    const p = motor.aplicar(partida, d);
    guardar(p);
    setLeidos(motor.ver(partida).registro.length);
    setPartida(p);
  };
  /** Vuelve a un momento de la partida terminada y sigue desde ahí. */
  const volver = (decisiones: number) => {
    if (!partida) return;
    const p = motor.repetir(partida.codigo, partida.modo, partida.decisiones.slice(0, decisiones));
    guardar(p);
    setLeidos(Math.max(0, motor.ver(p).registro.length - 3));
    setPartida(p);
    scrollTo(0, 0);
  };
  const salir = () => {
    borrar();
    setGuardada(undefined);
    setPartida(undefined);
  };

  if (partida?.fin) {
    return (
      <Final
        partida={partida}
        contenido={contenido}
        otra={salir}
        volver={volver}
        repetir={() => empezar(partida.codigo)}
      />
    );
  }
  if (partida) {
    return (
      <Oficina
        vista={motor.ver(partida)}
        opciones={motor.opciones(partida)}
        contenido={contenido}
        leidos={leidos}
        decidir={decidir}
        pistas={pistas}
        ponerPistas={ponerPistas}
      />
    );
  }
  if (porEmpezar) {
    return (
      <Presentacion
        contenido={contenido}
        entrar={(conPistas) => {
          ponerPistas(conPistas);
          empezar(porEmpezar);
        }}
        salir={() => setPorEmpezar(undefined)}
      />
    );
  }
  return (
    <Portada
      guardada={guardada}
      continuar={() => {
        if (!guardada) return;
        setLeidos(Math.max(0, motor.ver(guardada).registro.length - 3));
        setPartida(guardada);
      }}
      empezar={setPorEmpezar}
    />
  );
}

const EJEMPLO = `MARTES-${contenido.version}-4F7K`;
const ESCENA_INICIAL = {
  minuto: contenido.ajustes.inicio,
  recuperado: false,
  aislada: false,
  enPapel: false,
  notas: 0,
  trabajan: ['iker'],
  esperan: ['lola'],
  camion: true,
};

function Portada({
  guardada,
  continuar,
  empezar,
}: {
  guardada: Partida | undefined;
  continuar: () => void;
  empezar: (codigo: string) => void;
}) {
  // Un enlace puede traer el martes escrito: …/#MARTES-2-4F7K
  const [texto, setTexto] = useState(() => location.hash.slice(1, 40));
  const [error, setError] = useState('');
  const usar = () => {
    const r = leerCodigo(texto, contenido.version);
    if (r.ok) empezar(r.codigo);
    else {
      setError(
        r.motivo === 'formato'
          ? `Ese código no parece un martes. Debe ser como ${EJEMPLO}.`
          : 'Ese código es de otra versión del juego y ya no daría el mismo martes.',
      );
    }
  };
  return (
    <main className="portada">
      <OficinaDibujada escena={ESCENA_INICIAL} />
      <p className="hora">9:07</p>
      <h1>Un martes cualquiera</h1>
      <p className="entrada">
        En almacén no se abren los pedidos. Seguro que no es nada. Un simulacro de incidente en el
        que diriges la tecnología de Cajas Valdehueso: averigua qué pasa, páralo y cuéntalo bien
        antes de las 19:30.
      </p>
      <div className="fila">
        {guardada && !guardada.fin && (
          <button className="principal" onClick={continuar}>
            Seguir a las {hora(guardada.minuto)}
          </button>
        )}
        <button
          className={guardada && !guardada.fin ? '' : 'principal'}
          onClick={() => empezar(alAzar())}
        >
          Empezar un martes
        </button>
      </div>
      <p className="nota tras">
        No hace falta saber de informática. Puedes dejarlo a medias y seguir otro día.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          usar();
        }}
      >
        <label htmlFor="codigo">¿Te han pasado un código?</label>
        <div className="fila">
          <input
            id="codigo"
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value);
              setError('');
            }}
            placeholder={EJEMPLO}
            autoComplete="off"
            aria-describedby="error-codigo"
          />
          <button>Jugar ese martes</button>
        </div>
        <p id="error-codigo" className="error" role="alert">
          {error}
        </p>
      </form>
      <p className="nota">
        La empresa, las personas y los incidentes son inventados. La partida se guarda solo en este
        navegador y no se envía a ningún sitio.
      </p>
    </main>
  );
}
