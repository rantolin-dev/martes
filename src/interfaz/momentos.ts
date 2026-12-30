import type { Partida, Suceso, TipoSuceso } from '../motor/index.ts';

/** Lo que tuerce o endereza un día, de más a menos grave. */
const GIROS: TipoSuceso[] = [
  'relevo',
  'perdida',
  'reabierto',
  'recaida',
  'pruebas_borradas',
  'promesa_rota',
  'camion_vacio',
  'copia_defectuosa',
  'sin_respuesta',
];

export type Momento = {
  suceso: Suceso;
  /** Qué llevó hasta ahí, de lo primero a lo último. */
  cadena: Suceso[];
  /** Cuántas decisiones hay que conservar para volver justo antes. */
  antes?: number;
};

/** Sigue los `porque` hacia atrás hasta la última decisión del jugador. */
function rastrear(registro: Suceso[], suceso: Suceso): Pick<Momento, 'cadena' | 'antes'> {
  const porId = new Map(registro.map((s) => [s.id, s]));
  const cadena: Suceso[] = [];
  let actual = suceso;
  for (let i = 0; i < 6; i++) {
    const previo = actual.porque.map((id) => porId.get(id)).find((s) => s !== undefined);
    if (!previo || previo.tipo === 'aviso_inicial') break;
    cadena.unshift(previo);
    if (previo.decision !== undefined && previo.tipo !== 'causa_fijada') {
      return { cadena, antes: previo.decision };
    }
    actual = previo;
  }
  return suceso.decision === undefined ? { cadena } : { cadena, antes: suceso.decision };
}

/** Los tres giros más importantes de la partida, en orden de reloj. */
export function momentos({ registro }: Partida): Momento[] {
  const vistos = new Set<string>();
  return registro
    .filter((s) => GIROS.includes(s.tipo))
    .sort((a, b) => GIROS.indexOf(a.tipo) - GIROS.indexOf(b.tipo) || a.minuto - b.minuto)
    .filter((s) => {
      // Un giro de cada clase basta: tres promesas rotas cuentan la misma historia.
      if (vistos.has(s.tipo)) return false;
      vistos.add(s.tipo);
      return true;
    })
    .slice(0, 3)
    .sort((a, b) => a.minuto - b.minuto)
    .map((suceso) => ({ suceso, ...rastrear(registro, suceso) }));
}
