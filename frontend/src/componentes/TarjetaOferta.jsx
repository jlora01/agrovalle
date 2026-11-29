// <TarjetaOferta>: muestro una oferta de cosecha. Es reutilizable: la uso en el listado
// y decido qué botones mostrar según las props que me pasen (pedir, editar, eliminar).
import { useState } from 'react';
import { Insignia } from './Comunes.jsx';
import { pesos, fecha } from '../api.js';

// Foto general de cada rubro: la busco en public/imagenes/rubros/. Si el productor subió su propia
// foto, uso esa primero. Si no hay ninguna de las dos, muestro un ícono para que la tarjeta no quede vacía.
const FOTOS_RUBRO = {
  'Habichuela roja': 'habichuela-roja.jpg', 'Maíz': 'maiz.jpg', 'Guandul': 'guandul.jpg', 'Batata': 'batata.jpg',
  'Yuca': 'yuca.jpg', 'Maní': 'mani.jpg', 'Ají cubanela': 'aji-cubanela.jpg', 'Auyama': 'auyama.jpg'
};
const ICONOS = { 'Habichuela roja': '🫘', 'Maíz': '🌽', 'Guandul': '🫛', 'Batata': '🍠', 'Yuca': '🥔', 'Maní': '🥜', 'Ají cubanela': '🫑', 'Auyama': '🎃' };

export default function TarjetaOferta({ oferta, onPedir, onEditar, onEliminar }) {
  const titulo = `oferta-${oferta.id}-titulo`;
  // Guardo cuántas fotos fallaron al cargar para pasar a la siguiente opción (foto propia → foto del rubro → ícono).
  const [fallos, setFallos] = useState(0);
  const opciones = [oferta.imagenUrl, FOTOS_RUBRO[oferta.rubro] && `/imagenes/rubros/${FOTOS_RUBRO[oferta.rubro]}`].filter(Boolean);
  const foto = opciones[fallos];
  return (
    <article className="tarjeta tarjeta-oferta" aria-labelledby={titulo}>
      {foto ? (
        <img src={foto} alt={`Foto de ${oferta.rubro} ofrecido por ${oferta.productor?.nombre}`} className="foto-oferta" loading="lazy" onError={() => setFallos(fallos + 1)} />
      ) : (
        <div className="foto-oferta foto-oferta-icono" aria-hidden="true">{ICONOS[oferta.rubro] || '🌱'}</div>
      )}
      <div className="tarjeta-cabeza">
        <h3 id={titulo}>{oferta.rubro}</h3>
        <Insignia estado={oferta.estado} />
      </div>
      <p className="precio">{pesos(oferta.precioUnidad)} <span>/ {oferta.unidad}</span></p>
      <dl className="datos-oferta">
        <div><dt>Disponible</dt><dd>{oferta.cantidad} {oferta.unidad}(s)</dd></div>
        <div><dt>Hasta</dt><dd>{fecha(oferta.disponibleHasta)}</dd></div>
        <div><dt>Lugar</dt><dd>{oferta.municipio}, {oferta.provincia}</dd></div>
        {oferta.distanciaKm !== undefined && <div><dt>Distancia</dt><dd>📍 {oferta.distanciaKm} km de ti</dd></div>}
        <div><dt>Productor</dt><dd>{oferta.productor?.nombre}</dd></div>
        {oferta.centro && <div><dt>Acopio</dt><dd>{oferta.centro.nombre}</dd></div>}
      </dl>
      {oferta.descripcion && <p className="descripcion">{oferta.descripcion}</p>}
      {(onPedir || onEditar || onEliminar) && (
        <div className="acciones">
          {onPedir && oferta.estado === 'disponible' && (
            <button type="button" className="boton-principal" onClick={() => onPedir(oferta)}>Hacer pedido<span className="solo-lector"> de {oferta.rubro}</span></button>
          )}
          {onEditar && <button type="button" className="boton-secundario" onClick={() => onEditar(oferta)}>Editar<span className="solo-lector"> {oferta.rubro}</span></button>}
          {onEliminar && <button type="button" className="boton-peligro" onClick={() => onEliminar(oferta)}>Eliminar<span className="solo-lector"> {oferta.rubro}</span></button>}
        </div>
      )}
    </article>
  );
}
