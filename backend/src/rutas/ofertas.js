// Rutas del recurso principal: las OFERTAS de cosecha que publican los productores.
// Aquí está el CRUD completo: listar (con filtros), ver detalle, crear, modificar y eliminar.
import { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as db from '../db.js';
import { requiereSesion, requiereRol } from '../middleware/auth.js';
import { validarOferta, validarImagen, leerCoordenadas, distanciaKm } from '../validaciones.js';

// Carpeta donde guardo las fotos de las ofertas; Express la sirve en /uploads (ver app.js).
export const CARPETA_FOTOS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'uploads', 'ofertas');

// Guardo la foto en disco con un nombre único y devuelvo la URL pública. Si ya tenía una, borro la anterior.
function guardarFoto(oferta, imagen) {
  fs.mkdirSync(CARPETA_FOTOS, { recursive: true });
  borrarFoto(oferta);
  const nombre = `oferta-${oferta.id}-${Date.now()}.${imagen.extension}`;
  fs.writeFileSync(path.join(CARPETA_FOTOS, nombre), imagen.bytes);
  return `/uploads/ofertas/${nombre}`;
}

// Elimino el archivo de la foto si existe (cuando la cambian, la quitan o se borra la oferta).
function borrarFoto(oferta) {
  if (!oferta.imagenUrl) return;
  try { fs.rmSync(path.join(CARPETA_FOTOS, path.basename(oferta.imagenUrl))); } catch { /* ya no existía */ }
}

const router = Router();

// Agrego a cada oferta los nombres del rubro, del productor y del centro, para que el frontend
// no tenga que hacer tres consultas extra por cada tarjeta.
export function enriquecerOferta(o, origen = null) {
  const rubro = db.buscarPorId('rubros', o.rubroId);
  const productor = db.buscarPorId('usuarios', o.productorId);
  const centro = o.centroId ? db.buscarPorId('centros', o.centroId) : null;
  return {
    ...o,
    rubro: rubro ? rubro.nombre : 'Desconocido',
    unidad: rubro ? rubro.unidad : 'unidad',
    productor: productor ? { id: productor.id, nombre: productor.nombre, telefono: productor.telefono } : null,
    centro: centro ? { id: centro.id, nombre: centro.nombre } : null,
    distanciaKm: origen ? distanciaKm(origen, o) : undefined
  };
}

// GET /api/ofertas -> listo las ofertas. Acepto filtros por la URL:
// ?rubro=texto &provincia=San Juan &estado=disponible &precioMax=2000 &cantidadMin=50 &lat=..&lng=.. &radioKm=30
router.get('/', (req, res) => {
  const { rubro, provincia, estado, precioMax, cantidadMin, radioKm, orden } = req.query;
  const origen = leerCoordenadas(req.query);
  if (origen === 'invalidas') return res.status(400).json({ error: 'Las coordenadas lat y lng no son válidas.' });

  let lista = db.coleccion('ofertas').map((o) => enriquecerOferta(o, origen));
  if (rubro) lista = lista.filter((o) => o.rubro.toLowerCase().includes(String(rubro).toLowerCase()));
  if (provincia) lista = lista.filter((o) => o.provincia === provincia);
  if (estado) lista = lista.filter((o) => o.estado === estado);
  if (precioMax) lista = lista.filter((o) => o.precioUnidad <= Number(precioMax));
  if (cantidadMin) lista = lista.filter((o) => o.cantidad >= Number(cantidadMin));
  if (origen && radioKm) lista = lista.filter((o) => o.distanciaKm <= Number(radioKm));

  // Si me mandan la ubicación, ordeno de la más cercana a la más lejana; si no, de la más reciente a la más vieja.
  if (origen || orden === 'distancia') lista.sort((a, b) => (a.distanciaKm ?? 0) - (b.distanciaKm ?? 0));
  else if (orden === 'precio') lista.sort((a, b) => a.precioUnidad - b.precioUnidad);
  else lista.sort((a, b) => b.creadaEn.localeCompare(a.creadaEn));

  res.json({ total: lista.length, datos: lista });
});

// GET /api/ofertas/:id -> devuelvo el detalle de una oferta o 404 si no existe.
router.get('/:id', (req, res) => {
  const oferta = db.buscarPorId('ofertas', req.params.id);
  if (!oferta) return res.status(404).json({ error: `No existe la oferta con id ${req.params.id}.` });
  res.json(enriquecerOferta(oferta));
});

// Reviso que el centro de acopio exista y que el rubro exista; si no, respondo 400.
function revisarRelaciones(d) {
  if (d.rubroId !== undefined && !db.buscarPorId('rubros', d.rubroId)) return 'El rubro indicado no existe.';
  if (d.centroId && !db.buscarPorId('centros', d.centroId)) return 'El centro de acopio indicado no existe.';
  return null;
}

// POST /api/ofertas -> solo un productor con sesión puede publicar su cosecha.
router.post('/', requiereSesion, requiereRol('productor'), (req, res) => {
  const errores = validarOferta(req.body);
  if (errores.length) return res.status(400).json({ error: 'Los datos de la oferta no son válidos.', detalles: errores });
  const relacion = revisarRelaciones(req.body);
  if (relacion) return res.status(400).json({ error: relacion });
  // La foto es opcional; si viene, primero compruebo que sea una imagen válida.
  const imagen = req.body.imagen ? validarImagen(req.body.imagen) : null;
  if (imagen?.error) return res.status(400).json({ error: imagen.error, detalles: [{ campo: 'imagen', mensaje: imagen.error }] });

  // Si el productor no envía coordenadas, uso las del centro de acopio para poder ubicar la oferta en el mapa.
  const centro = req.body.centroId ? db.buscarPorId('centros', req.body.centroId) : null;
  const { rubroId, cantidad, precioUnidad, disponibleHasta, provincia, municipio, descripcion = '', centroId = null } = req.body;
  const nueva = db.insertar('ofertas', {
    productorId: req.usuario.id,
    rubroId, centroId, cantidad, precioUnidad, disponibleHasta, provincia, municipio,
    lat: Number.isFinite(req.body.lat) ? req.body.lat : centro?.lat ?? 18.8056,
    lng: Number.isFinite(req.body.lng) ? req.body.lng : centro?.lng ?? -71.229,
    descripcion: descripcion.trim(),
    estado: cantidad > 0 ? 'disponible' : 'agotada',
    imagenUrl: null,
    creadaEn: new Date().toISOString()
  });
  if (imagen) db.actualizar('ofertas', nueva.id, { imagenUrl: guardarFoto(nueva, imagen) });
  db.registrarHistorial('oferta', nueva.id, 'creada', req.usuario.id);
  res.status(201).location(`/api/ofertas/${nueva.id}`).json(enriquecerOferta(nueva));
});

// Compruebo que quien modifica o elimina la oferta sea su dueño (o un administrador).
function cargarPropia(req, res) {
  const oferta = db.buscarPorId('ofertas', req.params.id);
  if (!oferta) { res.status(404).json({ error: `No existe la oferta con id ${req.params.id}.` }); return null; }
  if (oferta.productorId !== req.usuario.id && req.usuario.rol !== 'admin') {
    res.status(403).json({ error: 'Solo el productor que publicó esta oferta puede modificarla.' }); return null;
  }
  return oferta;
}

// PATCH /api/ofertas/:id -> actualizo solo los campos enviados (precio, cantidad, fecha, estado...).
router.patch('/:id', requiereSesion, requiereRol('productor'), (req, res) => {
  const oferta = cargarPropia(req, res);
  if (!oferta) return;
  const permitidos = ['rubroId', 'centroId', 'cantidad', 'precioUnidad', 'disponibleHasta', 'provincia', 'municipio', 'descripcion', 'estado'];
  const cambios = Object.fromEntries(Object.entries(req.body).filter(([k]) => permitidos.includes(k)));
  const cambiaFoto = req.body.imagen !== undefined;
  if (!Object.keys(cambios).length && !cambiaFoto) return res.status(400).json({ error: 'No enviaste ningún campo para actualizar.' });
  const errores = validarOferta(cambios, true);
  if (errores.length) return res.status(400).json({ error: 'Los datos de la oferta no son válidos.', detalles: errores });
  const relacion = revisarRelaciones(cambios);
  if (relacion) return res.status(400).json({ error: relacion });
  // Si la cantidad llega a cero, marco la oferta como agotada automáticamente.
  if (cambios.cantidad === 0) cambios.estado = 'agotada';
  // "imagen" con una data URL cambia la foto; "imagen": null la quita.
  if (cambiaFoto) {
    if (req.body.imagen === null) {
      borrarFoto(oferta);
      cambios.imagenUrl = null;
    } else {
      const imagen = validarImagen(req.body.imagen);
      if (imagen.error) return res.status(400).json({ error: imagen.error, detalles: [{ campo: 'imagen', mensaje: imagen.error }] });
      cambios.imagenUrl = guardarFoto(oferta, imagen);
    }
  }
  const actualizada = db.actualizar('ofertas', oferta.id, cambios);
  db.registrarHistorial('oferta', oferta.id, 'actualizada', req.usuario.id);
  res.json(enriquecerOferta(actualizada));
});

// DELETE /api/ofertas/:id -> elimino la oferta, pero no la dejo borrar si tiene pedidos activos.
router.delete('/:id', requiereSesion, requiereRol('productor'), (req, res) => {
  const oferta = cargarPropia(req, res);
  if (!oferta) return;
  const activos = db.coleccion('pedidos').some((p) => p.ofertaId === oferta.id && ['pendiente', 'confirmado'].includes(p.estado));
  if (activos) return res.status(409).json({ error: 'No puedes eliminar una oferta con pedidos pendientes o confirmados.' });
  borrarFoto(oferta);
  db.eliminar('ofertas', oferta.id);
  db.registrarHistorial('oferta', oferta.id, 'eliminada', req.usuario.id);
  res.status(204).end();
});

export default router;
