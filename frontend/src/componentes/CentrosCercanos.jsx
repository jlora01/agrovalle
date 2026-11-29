// <CentrosCercanos>: uso la geolocalización del navegador para mostrar los centros de acopio
// más cercanos y su espacio libre. Si el usuario no da permiso, muestro la lista sin distancias.
import { useEffect, useState } from 'react';
import { EstadoCarga } from './Comunes.jsx';
import { llamarApi, aQuery } from '../api.js';

export default function CentrosCercanos({ ubicacion, onUbicar, buscandoUbicacion, errorUbicacion }) {
  const [centros, setCentros] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  async function cargar() {
    setCargando(true);
    setError('');
    try {
      const r = await llamarApi('/centros' + aQuery(ubicacion ? { lat: ubicacion.lat, lng: ubicacion.lng } : {}));
      setCentros(r.datos);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  // Vuelvo a pedir los centros cada vez que cambia la ubicación, para reordenarlos por distancia.
  useEffect(() => { cargar(); }, [ubicacion]);

  return (
    <section className="tarjeta" aria-labelledby="titulo-centros">
      <div className="tarjeta-cabeza">
        <h2 id="titulo-centros">Centros de acopio {ubicacion ? 'cerca de ti' : ''}</h2>
        {!ubicacion && (
          <button type="button" className="boton-secundario boton-pequeno" onClick={onUbicar} disabled={buscandoUbicacion}>
            {buscandoUbicacion ? 'Ubicando…' : '📍 Ordenar por cercanía'}
          </button>
        )}
      </div>
      {errorUbicacion && <p className="estado estado-vacio" role="status">{errorUbicacion}</p>}
      <EstadoCarga cargando={cargando} error={error} onReintentar={cargar} vacio={!centros.length}>
        <ul className="lista-centros">
          {centros.map((c) => {
            const libre = Math.round((c.disponibleQuintales / c.capacidadQuintales) * 100);
            return (
              <li key={c.id}>
                <div>
                  <strong>{c.nombre}</strong>
                  <span>{c.municipio}, {c.provincia}{c.distanciaKm !== undefined && ` · 📍 ${c.distanciaKm} km`}</span>
                </div>
                <div className="capacidad">
                  {/* Uso un elemento meter nativo para que el lector de pantalla anuncie el porcentaje. */}
                  <meter min="0" max="100" low="25" high="60" optimum="100" value={libre} aria-label={`Espacio libre en ${c.nombre}`}>{libre}%</meter>
                  <small>{c.disponibleQuintales.toLocaleString('es-DO')} qq libres ({libre}%)</small>
                </div>
              </li>
            );
          })}
        </ul>
      </EstadoCarga>
    </section>
  );
}
