// En este archivo preparo los datos iniciales de AgroValle.
// Los uso para que la aplicación arranque con información realista de la región El Valle
// (San Juan y Elías Piña) y no se vea vacía la primera vez que la abrimos.
import { hashClave } from './middleware/auth.js';

// Aquí defino la fecha base para que los datos de ejemplo tengan fechas coherentes.
const hoy = new Date();
const enDias = (n) => new Date(hoy.getTime() + n * 86400000).toISOString().slice(0, 10);
const haceDias = (n) => new Date(hoy.getTime() - n * 86400000).toISOString();

export function crearDatosIniciales() {
  return {
    // Guardo los contadores para generar ids nuevos sin repetir.
    secuencias: { usuarios: 9, rubros: 8, centros: 5, ofertas: 8, pedidos: 3, transportes: 2, historial: 6 },

    // ENTIDAD 1: usuarios. Cada uno tiene un rol que define qué puede hacer en la API.
    usuarios: [
      { id: 1, nombre: 'Administración AgroValle', correo: 'admin@agrovalle.do', rol: 'admin', telefono: '809-557-0000', municipio: 'San Juan de la Maguana', clave: hashClave('Admin2026!') },
      { id: 2, nombre: 'Julián Encarnación', correo: 'productor@agrovalle.do', rol: 'productor', telefono: '809-557-1122', municipio: 'Las Matas de Farfán', clave: hashClave('Agro2026!') },
      { id: 3, nombre: 'Rosa Montero', correo: 'rosa@agrovalle.do', rol: 'productor', telefono: '809-527-3344', municipio: 'El Cercado', clave: hashClave('Agro2026!') },
      { id: 4, nombre: 'Colmado La Esperanza', correo: 'comprador@agrovalle.do', rol: 'comprador', telefono: '809-685-4455', municipio: 'Santo Domingo Este', clave: hashClave('Compra2026!') },
      { id: 5, nombre: 'Ramón Ogando (camión 5 ton)', correo: 'transportista@agrovalle.do', rol: 'transportista', telefono: '829-410-6677', municipio: 'San Juan de la Maguana', clave: hashClave('Ruta2026!') },
      { id: 6, nombre: 'Supermercado El Valle', correo: 'supervalle@agrovalle.do', rol: 'comprador', telefono: '809-557-8899', municipio: 'San Juan de la Maguana', clave: hashClave('Compra2026!') },
      // Cuentas de administración: una para el profesor (para que pruebe todo el sistema) y una para cada integrante del grupo.
      { id: 7, nombre: 'Edian Franklin Franco De los Santos', correo: 'edian.franco@agrovalle.do', rol: 'admin', telefono: '', municipio: 'Santo Domingo', clave: hashClave('ProfesorINF516!') },
      { id: 8, nombre: 'Hugo Sdarllin García Pérez', correo: 'hugo@agrovalle.do', rol: 'admin', telefono: '', municipio: 'Santo Domingo', clave: hashClave('HugoGrupo9!') },
      { id: 9, nombre: 'Javier De Jesús Lora Brea', correo: 'jlora@agrovalle.do', rol: 'admin', telefono: '', municipio: 'Santo Domingo Este', clave: hashClave('JavierGrupo9!') }
    ],

    // ENTIDAD 2: rubros agrícolas típicos de la región.
    rubros: [
      { id: 1, nombre: 'Habichuela roja', unidad: 'quintal' },
      { id: 2, nombre: 'Maíz', unidad: 'quintal' },
      { id: 3, nombre: 'Guandul', unidad: 'saco' },
      { id: 4, nombre: 'Batata', unidad: 'quintal' },
      { id: 5, nombre: 'Yuca', unidad: 'quintal' },
      { id: 6, nombre: 'Maní', unidad: 'quintal' },
      { id: 7, nombre: 'Ají cubanela', unidad: 'caja' },
      { id: 8, nombre: 'Auyama', unidad: 'unidad' }
    ],

    // ENTIDAD 3: centros de acopio con sus coordenadas para la geolocalización.
    centros: [
      { id: 1, nombre: 'Centro de Acopio San Juan', municipio: 'San Juan de la Maguana', provincia: 'San Juan', lat: 18.8056, lng: -71.229, capacidadQuintales: 5000, ocupadoQuintales: 1850, telefono: '809-557-2000' },
      { id: 2, nombre: 'Acopio Las Matas de Farfán', municipio: 'Las Matas de Farfán', provincia: 'San Juan', lat: 18.8733, lng: -71.5167, capacidadQuintales: 2500, ocupadoQuintales: 900, telefono: '809-527-2100' },
      { id: 3, nombre: 'Almacén Comendador', municipio: 'Comendador', provincia: 'Elías Piña', lat: 18.8764, lng: -71.7044, capacidadQuintales: 1800, ocupadoQuintales: 1500, telefono: '809-527-0300' },
      { id: 4, nombre: 'Acopio El Cercado', municipio: 'El Cercado', provincia: 'San Juan', lat: 18.7272, lng: -71.5183, capacidadQuintales: 1500, ocupadoQuintales: 300, telefono: '809-527-4400' },
      { id: 5, nombre: 'Centro Vallejuelo', municipio: 'Vallejuelo', provincia: 'San Juan', lat: 18.6564, lng: -71.3325, capacidadQuintales: 1200, ocupadoQuintales: 200, telefono: '809-527-5500' }
    ],

    // ENTIDAD 4: ofertas de cosecha. Se relacionan con un productor, un rubro y un centro de acopio.
    ofertas: [
      { id: 1, productorId: 2, rubroId: 1, centroId: 2, cantidad: 120, precioUnidad: 6500, disponibleHasta: enDias(10), provincia: 'San Juan', municipio: 'Las Matas de Farfán', lat: 18.875, lng: -71.51, descripcion: 'Habichuela roja recién cosechada, secada al sol.', estado: 'disponible', creadaEn: haceDias(2) },
      { id: 2, productorId: 2, rubroId: 2, centroId: 2, cantidad: 300, precioUnidad: 1800, disponibleHasta: enDias(15), provincia: 'San Juan', municipio: 'Las Matas de Farfán', lat: 18.87, lng: -71.52, descripcion: 'Maíz seco en grano, ideal para molino o pienso.', estado: 'disponible', creadaEn: haceDias(4) },
      { id: 3, productorId: 3, rubroId: 3, centroId: 4, cantidad: 80, precioUnidad: 2200, disponibleHasta: enDias(5), provincia: 'San Juan', municipio: 'El Cercado', lat: 18.73, lng: -71.52, descripcion: 'Guandul verde en vaina, cosecha de esta semana.', estado: 'disponible', creadaEn: haceDias(1) },
      { id: 4, productorId: 3, rubroId: 4, centroId: 4, cantidad: 60, precioUnidad: 1500, disponibleHasta: enDias(7), provincia: 'San Juan', municipio: 'El Cercado', lat: 18.725, lng: -71.515, descripcion: 'Batata morada de buen tamaño.', estado: 'disponible', creadaEn: haceDias(3) },
      { id: 5, productorId: 2, rubroId: 6, centroId: 1, cantidad: 40, precioUnidad: 5200, disponibleHasta: enDias(20), provincia: 'San Juan', municipio: 'San Juan de la Maguana', lat: 18.81, lng: -71.23, descripcion: 'Maní en cáscara, limpio.', estado: 'disponible', creadaEn: haceDias(6) },
      { id: 6, productorId: 3, rubroId: 7, centroId: 3, cantidad: 90, precioUnidad: 950, disponibleHasta: enDias(4), provincia: 'Elías Piña', municipio: 'Comendador', lat: 18.877, lng: -71.70, descripcion: 'Ají cubanela fresco en cajas de 25 lb.', estado: 'disponible', creadaEn: haceDias(1) },
      { id: 7, productorId: 2, rubroId: 5, centroId: 5, cantidad: 150, precioUnidad: 1100, disponibleHasta: enDias(12), provincia: 'San Juan', municipio: 'Vallejuelo', lat: 18.655, lng: -71.33, descripcion: 'Yuca blanca, se cosecha por encargo.', estado: 'disponible', creadaEn: haceDias(5) },
      { id: 8, productorId: 3, rubroId: 8, centroId: 1, cantidad: 0, precioUnidad: 120, disponibleHasta: enDias(2), provincia: 'San Juan', municipio: 'San Juan de la Maguana', lat: 18.80, lng: -71.24, descripcion: 'Auyama criolla.', estado: 'agotada', creadaEn: haceDias(9) }
    ],

    // ENTIDAD 5: pedidos que hacen los compradores sobre una oferta.
    pedidos: [
      { id: 1, ofertaId: 8, compradorId: 4, cantidad: 200, total: 24000, destino: 'Santo Domingo Este', estado: 'entregado', creadoEn: haceDias(8) },
      { id: 2, ofertaId: 1, compradorId: 6, cantidad: 30, total: 195000, destino: 'San Juan de la Maguana', estado: 'confirmado', creadoEn: haceDias(1) },
      { id: 3, ofertaId: 3, compradorId: 4, cantidad: 20, total: 44000, destino: 'Santo Domingo Este', estado: 'pendiente', creadoEn: haceDias(0) }
    ],

    // ENTIDAD 6: transportes. Se generan cuando un pedido se confirma, para evitar viajes vacíos.
    transportes: [
      { id: 1, pedidoId: 1, transportistaId: 5, origen: 'Centro de Acopio San Juan', destino: 'Santo Domingo Este', fechaSalida: haceDias(7).slice(0, 10), estado: 'entregado' },
      { id: 2, pedidoId: 2, transportistaId: null, origen: 'Acopio Las Matas de Farfán', destino: 'San Juan de la Maguana', fechaSalida: enDias(1), estado: 'sin_asignar' }
    ],

    // ENTIDAD 7: historial. Aquí registro cada cambio importante para poder auditarlo después.
    historial: [
      { id: 1, entidad: 'pedido', entidadId: 1, accion: 'creado', usuarioId: 4, fecha: haceDias(8) },
      { id: 2, entidad: 'pedido', entidadId: 1, accion: 'confirmado', usuarioId: 3, fecha: haceDias(8) },
      { id: 3, entidad: 'transporte', entidadId: 1, accion: 'asignado', usuarioId: 5, fecha: haceDias(7) },
      { id: 4, entidad: 'transporte', entidadId: 1, accion: 'entregado', usuarioId: 5, fecha: haceDias(6) },
      { id: 5, entidad: 'pedido', entidadId: 2, accion: 'confirmado', usuarioId: 2, fecha: haceDias(1) },
      { id: 6, entidad: 'pedido', entidadId: 3, accion: 'creado', usuarioId: 4, fecha: haceDias(0) }
    ]
  };
}
