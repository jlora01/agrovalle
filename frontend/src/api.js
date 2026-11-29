// En este archivo concentro todas las llamadas a la API de AgroValle con fetch().
// Así los componentes no repiten la URL, los encabezados ni el manejo de errores.

// En desarrollo Vite redirige /api al backend (ver vite.config.js); en producción puedo
// indicar otra dirección con la variable VITE_API_URL.
const BASE = import.meta.env.VITE_API_URL || '/api';

// Hago la solicitud y, si la API responde con error, lanzo un Error con el mensaje en español que ella envía.
export async function llamarApi(ruta, { metodo = 'GET', cuerpo, token } = {}) {
  let respuesta;
  try {
    respuesta = await fetch(BASE + ruta, {
      method: metodo,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined
    });
  } catch {
    // Si ni siquiera llego al servidor (sin internet o API apagada), lo explico de forma clara.
    throw new Error('No pude conectarme con el servidor de AgroValle. Verifica tu conexión e inténtalo de nuevo.');
  }
  if (respuesta.status === 204) return null;
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    const error = new Error(datos.error || `La API respondió con el código ${respuesta.status}.`);
    error.status = respuesta.status;
    error.detalles = datos.detalles || [];
    throw error;
  }
  return datos;
}

// Construyo la parte "?clave=valor" de la URL ignorando los filtros vacíos.
export function aQuery(parametros) {
  const limpios = Object.entries(parametros).filter(([, v]) => v !== '' && v !== null && v !== undefined);
  return limpios.length ? '?' + new URLSearchParams(limpios).toString() : '';
}

// Formateo los montos en pesos dominicanos.
export const pesos = (n) => new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP', maximumFractionDigits: 0 }).format(n);

// Formateo las fechas al estilo dominicano (día/mes/año).
export const fecha = (texto) => new Date(texto.length === 10 ? texto + 'T12:00:00' : texto).toLocaleDateString('es-DO', { day: '2-digit', month: 'short', year: 'numeric' });

// Reduzco la foto en el navegador antes de enviarla: máximo 900 px de ancho y formato JPEG.
// Así una foto de celular de 4 MB baja a unos 100-200 KB y la subida es rápida aunque la señal sea mala.
export function comprimirImagen(archivo, anchoMaximo = 900, calidad = 0.75) {
  return new Promise((resolver, rechazar) => {
    if (!/^image\/(jpeg|png|webp)$/.test(archivo.type)) return rechazar(new Error('Elige una foto JPG, PNG o WebP.'));
    const lector = new FileReader();
    lector.onerror = () => rechazar(new Error('No pude leer la foto.'));
    lector.onload = () => {
      const img = new Image();
      img.onerror = () => rechazar(new Error('El archivo no parece ser una imagen válida.'));
      img.onload = () => {
        const escala = Math.min(1, anchoMaximo / img.width);
        const lienzo = document.createElement('canvas');
        lienzo.width = Math.round(img.width * escala);
        lienzo.height = Math.round(img.height * escala);
        lienzo.getContext('2d').drawImage(img, 0, 0, lienzo.width, lienzo.height);
        resolver(lienzo.toDataURL('image/jpeg', calidad));
      };
      img.src = lector.result;
    };
    lector.readAsDataURL(archivo);
  });
}
