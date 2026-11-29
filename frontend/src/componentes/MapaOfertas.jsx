// <MapaOfertas>: mapa interactivo con Leaflet y OpenStreetMap.
// Muestro las ofertas (marcador verde), los centros de acopio (marcador marrón) y, si el usuario
// compartió su ubicación, dónde está él. Así el comprador ve de un vistazo qué le queda cerca.
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { pesos } from '../api.js';

// Creo los íconos con HTML y CSS para no depender de imágenes externas.
const icono = (clase, texto) => L.divIcon({ className: '', html: `<span class="marcador ${clase}">${texto}</span>`, iconSize: [30, 30], iconAnchor: [15, 15], popupAnchor: [0, -14] });

// Escapo el texto antes de ponerlo en el globo del mapa, por seguridad (evito inyectar HTML).
const seguro = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export default function MapaOfertas({ ofertas, centros, ubicacion }) {
  const contenedor = useRef(null);
  const mapa = useRef(null);
  const capa = useRef(null);

  // Creo el mapa una sola vez, centrado en el valle de San Juan.
  useEffect(() => {
    mapa.current = L.map(contenedor.current, { scrollWheelZoom: false }).setView([18.82, -71.45], 9);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(mapa.current);
    capa.current = L.layerGroup().addTo(mapa.current);
    return () => mapa.current.remove();
  }, []);

  // Cada vez que cambian las ofertas, los centros o la ubicación, vuelvo a dibujar los marcadores.
  useEffect(() => {
    if (!capa.current) return;
    capa.current.clearLayers();
    const puntos = [];
    ofertas.forEach((o) => {
      L.marker([o.lat, o.lng], { icon: icono('marcador-oferta', '🌾'), title: `${o.rubro} en ${o.municipio}` })
        .bindPopup(`<strong>${seguro(o.rubro)}</strong><br>${seguro(o.cantidad)} ${seguro(o.unidad)}(s) · ${pesos(o.precioUnidad)}<br>${seguro(o.municipio)}${o.distanciaKm !== undefined ? `<br>📍 ${o.distanciaKm} km de ti` : ''}`)
        .addTo(capa.current);
      puntos.push([o.lat, o.lng]);
    });
    centros.forEach((c) => {
      L.marker([c.lat, c.lng], { icon: icono('marcador-centro', '🏭'), title: c.nombre })
        .bindPopup(`<strong>${seguro(c.nombre)}</strong><br>Centro de acopio · ${seguro(c.municipio)}`)
        .addTo(capa.current);
      puntos.push([c.lat, c.lng]);
    });
    if (ubicacion) {
      L.marker([ubicacion.lat, ubicacion.lng], { icon: icono('marcador-yo', '●'), title: 'Tu ubicación' }).bindPopup('Estás aquí').addTo(capa.current);
      puntos.push([ubicacion.lat, ubicacion.lng]);
    }
    // Ajusto el zoom para que se vean todos los puntos.
    if (puntos.length) mapa.current.fitBounds(puntos, { padding: [30, 30], maxZoom: 12 });
  }, [ofertas, centros, ubicacion]);

  return (
    <section className="tarjeta mapa-tarjeta" aria-labelledby="titulo-mapa">
      <h3 id="titulo-mapa">Mapa de ofertas y centros de acopio</h3>
      <p className="ayuda">🌾 Ofertas · 🏭 Centros de acopio{ubicacion ? ' · ● Tu ubicación' : ''}. Toca un marcador para ver el detalle.</p>
      {/* Para lectores de pantalla, la misma información está en la lista de tarjetas de abajo. */}
      <div ref={contenedor} className="mapa" role="region" aria-label="Mapa interactivo. La misma información aparece en la lista de ofertas." />
    </section>
  );
}
