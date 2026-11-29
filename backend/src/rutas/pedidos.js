// Rutas de PEDIDOS y TRANSPORTES.
// Un comprador pide parte de una oferta; el productor lo confirma; al confirmarse
// se crea automáticamente un transporte que los transportistas pueden tomar.
import { Router } from 'express';
import * as db from '../db.js';
import { requiereSesion, requiereRol } from '../middleware/auth.js';
import { validarPedido } from '../validaciones.js';
import { enriquecerOferta } from './ofertas.js';

export const pedidos = Router();
export const transportes = Router();

// Agrego al pedido la información de la oferta y del comprador para mostrarla completa.
function enriquecerPedido(p) {
  const oferta = db.buscarPorId('ofertas', p.ofertaId);
  const comprador = db.buscarPorId('usuarios', p.compradorId);
  return { ...p, oferta: oferta ? enriquecerOferta(oferta) : null, comprador: comprador ? { id: comprador.id, nombre: comprador.nombre } : null };
}

// GET /api/pedidos -> cada usuario ve solo lo que le corresponde según su rol.
pedidos.get('/', requiereSesion, (req, res) => {
  const { id, rol } = req.usuario;
  let lista = db.coleccion('pedidos');
  if (rol === 'comprador') lista = lista.filter((p) => p.compradorId === id);
  if (rol === 'productor') lista = lista.filter((p) => db.buscarPorId('ofertas', p.ofertaId)?.productorId === id);
  if (rol === 'transportista') return res.status(403).json({ error: 'Los transportistas consultan /api/transportes.' });
  if (req.query.estado) lista = lista.filter((p) => p.estado === req.query.estado);
  const datos = lista.map(enriquecerPedido).sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));
  res.json({ total: datos.length, datos });
});

// POST /api/pedidos -> un comprador reserva una cantidad de una oferta disponible.
pedidos.post('/', requiereSesion, requiereRol('comprador'), (req, res) => {
  const errores = validarPedido(req.body);
  if (errores.length) return res.status(400).json({ error: 'Los datos del pedido no son válidos.', detalles: errores });
  const oferta = db.buscarPorId('ofertas', req.body.ofertaId);
  if (!oferta) return res.status(404).json({ error: 'La oferta que intentas comprar no existe.' });
  if (oferta.estado !== 'disponible') return res.status(409).json({ error: 'Esta oferta ya no está disponible.' });
  if (req.body.cantidad > oferta.cantidad) {
    return res.status(409).json({ error: `Solo quedan ${oferta.cantidad} unidades disponibles de esta oferta.` });
  }
  // Descuento la cantidad de la oferta en el momento del pedido para que dos compradores no reserven lo mismo.
  const restante = oferta.cantidad - req.body.cantidad;
  db.actualizar('ofertas', oferta.id, { cantidad: restante, estado: restante === 0 ? 'agotada' : 'disponible' });
  const nuevo = db.insertar('pedidos', {
    ofertaId: oferta.id,
    compradorId: req.usuario.id,
    cantidad: req.body.cantidad,
    total: req.body.cantidad * oferta.precioUnidad,
    destino: req.body.destino.trim(),
    estado: 'pendiente',
    creadoEn: new Date().toISOString()
  });
  db.registrarHistorial('pedido', nuevo.id, 'creado', req.usuario.id);
  res.status(201).json(enriquecerPedido(nuevo));
});

// Defino qué cambios de estado tienen sentido para no permitir, por ejemplo, "entregar" un pedido cancelado.
const TRANSICIONES = { pendiente: ['confirmado', 'cancelado'], confirmado: ['entregado', 'cancelado'], cancelado: [], entregado: [] };

// PATCH /api/pedidos/:id -> el productor confirma o cancela; el comprador solo puede cancelar el suyo.
pedidos.patch('/:id', requiereSesion, (req, res) => {
  const pedido = db.buscarPorId('pedidos', req.params.id);
  if (!pedido) return res.status(404).json({ error: `No existe el pedido con id ${req.params.id}.` });
  const nuevoEstado = req.body.estado;
  if (!TRANSICIONES[pedido.estado]?.includes(nuevoEstado)) {
    return res.status(400).json({ error: `No se puede pasar un pedido de "${pedido.estado}" a "${nuevoEstado}".` });
  }
  const oferta = db.buscarPorId('ofertas', pedido.ofertaId);
  const { id, rol } = req.usuario;
  const esProductor = oferta && oferta.productorId === id;
  const esComprador = pedido.compradorId === id;
  if (rol !== 'admin' && !esProductor && !(esComprador && nuevoEstado === 'cancelado')) {
    return res.status(403).json({ error: 'No tienes permiso para cambiar este pedido.' });
  }
  db.actualizar('pedidos', pedido.id, { estado: nuevoEstado });
  db.registrarHistorial('pedido', pedido.id, nuevoEstado, id);

  // Si se cancela, devuelvo la cantidad a la oferta para que otro comprador la pueda aprovechar.
  if (nuevoEstado === 'cancelado' && oferta) {
    db.actualizar('ofertas', oferta.id, { cantidad: oferta.cantidad + pedido.cantidad, estado: 'disponible' });
  }
  // Si se confirma, creo la operación de transporte desde el centro de acopio hasta el destino.
  if (nuevoEstado === 'confirmado') {
    const centro = oferta?.centroId ? db.buscarPorId('centros', oferta.centroId) : null;
    const t = db.insertar('transportes', {
      pedidoId: pedido.id, transportistaId: null,
      origen: centro ? centro.nombre : oferta?.municipio || 'Origen por definir',
      destino: pedido.destino,
      fechaSalida: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      estado: 'sin_asignar'
    });
    db.registrarHistorial('transporte', t.id, 'creado', id);
  }
  res.json(enriquecerPedido(db.buscarPorId('pedidos', pedido.id)));
});

// Agrego al transporte el pedido y el transportista asignado.
function enriquecerTransporte(t) {
  const pedido = db.buscarPorId('pedidos', t.pedidoId);
  const transportista = t.transportistaId ? db.buscarPorId('usuarios', t.transportistaId) : null;
  const oferta = pedido ? db.buscarPorId('ofertas', pedido.ofertaId) : null;
  const rubro = oferta ? db.buscarPorId('rubros', oferta.rubroId) : null;
  return {
    ...t,
    carga: pedido && rubro ? `${pedido.cantidad} ${rubro.unidad}(s) de ${rubro.nombre}` : 'Carga sin detalle',
    transportista: transportista ? { id: transportista.id, nombre: transportista.nombre, telefono: transportista.telefono } : null
  };
}

// GET /api/transportes -> listo las cargas; con ?estado=sin_asignar el transportista ve las que puede tomar.
transportes.get('/', requiereSesion, (req, res) => {
  let lista = db.coleccion('transportes');
  if (req.query.estado) lista = lista.filter((t) => t.estado === req.query.estado);
  if (req.query.mios === 'true') lista = lista.filter((t) => t.transportistaId === req.usuario.id);
  const datos = lista.map(enriquecerTransporte).sort((a, b) => a.fechaSalida.localeCompare(b.fechaSalida));
  res.json({ total: datos.length, datos });
});

const PASOS_TRANSPORTE = { sin_asignar: ['asignado'], asignado: ['en_ruta', 'sin_asignar'], en_ruta: ['entregado'], entregado: [] };

// PATCH /api/transportes/:id -> el transportista toma la carga, la pone en ruta y la marca entregada.
transportes.patch('/:id', requiereSesion, requiereRol('transportista'), (req, res) => {
  const t = db.buscarPorId('transportes', req.params.id);
  if (!t) return res.status(404).json({ error: `No existe el transporte con id ${req.params.id}.` });
  const nuevo = req.body.estado;
  if (!PASOS_TRANSPORTE[t.estado]?.includes(nuevo)) {
    return res.status(400).json({ error: `No se puede pasar un transporte de "${t.estado}" a "${nuevo}".` });
  }
  if (t.transportistaId && t.transportistaId !== req.usuario.id && req.usuario.rol !== 'admin') {
    return res.status(403).json({ error: 'Esta carga ya la tomó otro transportista.' });
  }
  const cambios = { estado: nuevo, transportistaId: nuevo === 'sin_asignar' ? null : t.transportistaId || req.usuario.id };
  db.actualizar('transportes', t.id, cambios);
  db.registrarHistorial('transporte', t.id, nuevo, req.usuario.id);
  // Cuando la carga se entrega, también doy por entregado el pedido.
  if (nuevo === 'entregado') {
    db.actualizar('pedidos', t.pedidoId, { estado: 'entregado' });
    db.registrarHistorial('pedido', t.pedidoId, 'entregado', req.usuario.id);
  }
  res.json(enriquecerTransporte(db.buscarPorId('transportes', t.id)));
});
