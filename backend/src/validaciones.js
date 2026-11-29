// En este archivo reúno las validaciones de los datos que llegan a la API.
// Cada función devuelve una lista de errores; si la lista está vacía, los datos son válidos.

const esTexto = (v) => typeof v === 'string' && v.trim().length > 0;
const esNumeroPositivo = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const esFecha = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

export const PROVINCIAS_VALLE = ['San Juan', 'Elías Piña'];

// Valido una oferta de cosecha. Con "parcial" en true acepto que falten campos (para PATCH).
export function validarOferta(d, parcial = false) {
  const errores = [];
  const revisar = (campo, ok, mensaje) => {
    if (d[campo] === undefined) {
      if (!parcial) errores.push({ campo, mensaje: `El campo "${campo}" es obligatorio.` });
    } else if (!ok(d[campo])) {
      errores.push({ campo, mensaje });
    }
  };
  revisar('rubroId', (v) => Number.isInteger(v) && v > 0, 'Debes seleccionar un rubro válido.');
  revisar('cantidad', (v) => typeof v === 'number' && v >= 0 && v <= 100000, 'La cantidad debe ser un número entre 0 y 100,000.');
  revisar('precioUnidad', (v) => esNumeroPositivo(v) && v <= 1000000, 'El precio debe ser un número mayor que 0.');
  revisar('disponibleHasta', esFecha, 'La fecha debe tener el formato AAAA-MM-DD.');
  revisar('provincia', (v) => PROVINCIAS_VALLE.includes(v), `La provincia debe ser una de: ${PROVINCIAS_VALLE.join(', ')}.`);
  revisar('municipio', esTexto, 'El municipio no puede estar vacío.');
  if (d.descripcion !== undefined && (typeof d.descripcion !== 'string' || d.descripcion.length > 300)) {
    errores.push({ campo: 'descripcion', mensaje: 'La descripción debe ser texto de máximo 300 caracteres.' });
  }
  if (d.centroId !== undefined && d.centroId !== null && !Number.isInteger(d.centroId)) {
    errores.push({ campo: 'centroId', mensaje: 'El centro de acopio no es válido.' });
  }
  if (d.estado !== undefined && !['disponible', 'agotada', 'vencida'].includes(d.estado)) {
    errores.push({ campo: 'estado', mensaje: 'El estado debe ser disponible, agotada o vencida.' });
  }
  // Reviso que la fecha de disponibilidad no esté en el pasado, porque no tendría sentido publicarla.
  if (d.disponibleHasta && esFecha(d.disponibleHasta) && d.disponibleHasta < new Date().toISOString().slice(0, 10)) {
    errores.push({ campo: 'disponibleHasta', mensaje: 'La fecha de disponibilidad no puede estar en el pasado.' });
  }
  return errores;
}

// Valido la imagen de la oferta. La recibo como "data URL" en base64 (data:image/jpeg;base64,....).
// Solo acepto JPG, PNG o WebP de máximo 600 KB para no llenar el servidor.
export const MAX_IMAGEN_BYTES = 600 * 1024;
export function validarImagen(dataUrl) {
  const coincide = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl));
  if (!coincide) return { error: 'La imagen debe ser JPG, PNG o WebP.' };
  const bytes = Buffer.from(coincide[2], 'base64');
  if (bytes.length > MAX_IMAGEN_BYTES) return { error: 'La imagen es muy pesada (máximo 600 KB).' };
  return { extension: coincide[1] === 'jpeg' ? 'jpg' : coincide[1], bytes };
}

// Valido un pedido nuevo de un comprador.
export function validarPedido(d) {
  const errores = [];
  if (!Number.isInteger(d.ofertaId)) errores.push({ campo: 'ofertaId', mensaje: 'Debes indicar la oferta que quieres comprar.' });
  if (!esNumeroPositivo(d.cantidad)) errores.push({ campo: 'cantidad', mensaje: 'La cantidad debe ser un número mayor que 0.' });
  if (!esTexto(d.destino)) errores.push({ campo: 'destino', mensaje: 'Debes indicar el lugar de entrega.' });
  return errores;
}

// Valido las coordenadas que llegan por la URL para la búsqueda por cercanía.
export function leerCoordenadas(query) {
  if (query.lat === undefined || query.lng === undefined) return null;
  const lat = Number(query.lat);
  const lng = Number(query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return 'invalidas';
  return { lat, lng };
}

// Calculo la distancia en kilómetros entre dos puntos con la fórmula de Haversine.
export function distanciaKm(a, b) {
  const rad = (g) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)) * 10) / 10;
}
