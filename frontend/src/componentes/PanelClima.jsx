// <PanelClima>: integración con una API externa de datos abiertos (Open-Meteo, sin clave).
// La justifico así: la lluvia decide cuándo conviene cosechar, secar la habichuela
// y sacar los camiones por los caminos vecinales de San Juan y Elías Piña.
import { useEffect, useState } from 'react';
import { EstadoCarga } from './Comunes.jsx';

const LUGARES = [
  { nombre: 'San Juan de la Maguana', lat: 18.8056, lng: -71.229 },
  { nombre: 'Comendador (Elías Piña)', lat: 18.8764, lng: -71.7044 }
];

// Convierto la probabilidad de lluvia en un consejo práctico para la cadena de suministro.
function consejo(prob) {
  if (prob >= 70) return { icono: '🌧️', texto: 'Lluvia probable: proteger la cosecha y evitar caminos de tierra.' };
  if (prob >= 40) return { icono: '🌦️', texto: 'Posibles chubascos: salir temprano con lona.' };
  return { icono: '☀️', texto: 'Buen día para cosechar y transportar.' };
}

export default function PanelClima() {
  const [dias, setDias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  async function cargar() {
    setCargando(true);
    setError('');
    try {
      const url = 'https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({
        latitude: LUGARES.map((l) => l.lat).join(','),
        longitude: LUGARES.map((l) => l.lng).join(','),
        daily: 'precipitation_probability_max,temperature_2m_max,temperature_2m_min',
        timezone: 'America/Santo_Domingo',
        forecast_days: '4'
      });
      const r = await fetch(url);
      if (!r.ok) throw new Error();
      const datos = await r.json();
      // Cuando pido varias ubicaciones, Open-Meteo me devuelve una lista; la convierto a un formato sencillo.
      const lista = (Array.isArray(datos) ? datos : [datos]).map((d, i) => ({
        lugar: LUGARES[i].nombre,
        pronostico: d.daily.time.map((t, j) => ({
          fecha: t,
          lluvia: d.daily.precipitation_probability_max[j] ?? 0,
          max: Math.round(d.daily.temperature_2m_max[j]),
          min: Math.round(d.daily.temperature_2m_min[j])
        }))
      }));
      setDias(lista);
    } catch {
      setError('No pude consultar el pronóstico de Open-Meteo en este momento.');
    } finally {
      setCargando(false);
    }
  }

  // Cargo el pronóstico una sola vez cuando el componente aparece en pantalla.
  useEffect(() => { cargar(); }, []);

  return (
    <section className="tarjeta clima" aria-labelledby="titulo-clima">
      <h2 id="titulo-clima">Pronóstico para cosechar y transportar</h2>
      <p className="ayuda">Datos abiertos de <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> para la región El Valle.</p>
      <EstadoCarga cargando={cargando} error={error} onReintentar={cargar}>
        <div className="clima-lugares">
          {dias.map((l) => (
            <div key={l.lugar}>
              <h3>{l.lugar}</h3>
              <ul className="clima-dias">
                {l.pronostico.map((d, i) => {
                  const c = consejo(d.lluvia);
                  return (
                    <li key={d.fecha} className={i === 0 ? 'hoy' : ''}>
                      <strong>{i === 0 ? 'Hoy' : new Date(d.fecha + 'T12:00').toLocaleDateString('es-DO', { weekday: 'short', day: 'numeric' })}</strong>
                      <span aria-hidden="true" className="clima-icono">{c.icono}</span>
                      <span>{d.lluvia}% lluvia · {d.min}–{d.max} °C</span>
                      {i === 0 && <small>{c.texto}</small>}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </EstadoCarga>
    </section>
  );
}
