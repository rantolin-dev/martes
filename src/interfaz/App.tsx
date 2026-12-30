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
import { borrar, guardar, recuperar } from './guardado.ts';
import { Oficina } from './Oficina.tsx';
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

  const empezar = (codigo: string) => {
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
      empezar={empezar}
    />
  );
}

function Portada({
  guardada,
  continuar,
  empezar,
}: {
  guardada: Partida | undefined;
  continuar: () => void;
  empezar: (codigo: string) => void;
}) {
  const [texto, setTexto] = useState('');
  const [error, setError] = useState('');
  const usar = () => {
    const r = leerCodigo(texto, contenido.version);
    if (r.ok) empezar(r.codigo);
    else {
      setError(
        r.motivo === 'formato'
          ? 'Ese código no parece un martes. Debe ser como MARTES-1-4F7K.'
          : 'Ese código es de otra versión del juego y ya no daría el mismo martes.',
      );
    }
  };
  return (
    <main className="portada">
      <p className="hora">9:07</p>
      <h1>Un martes cualquiera</h1>
      <p className="entrada">
        En almacén no se abren los pedidos. Seguro que no es nada. Eres responsable de tecnología de
        Cajas Valdehueso y tienes hasta las 19:30 para averiguar qué pasa, pararlo y contarlo bien.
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
            placeholder="MARTES-1-4F7K"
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
