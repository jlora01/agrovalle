// Rutas de apoyo: inicio de sesión, perfil, catálogos (rubros y centros de acopio) e historial.
import { Router } from 'express';
import * as db from '../db.js';
import { crearToken, verificarClave, requiereSesion, requiereRol } from '../middleware/auth.js';
import { leerCoordenadas, distanciaKm } from '../validaciones.js';

const router = Router();

// Quito la clave antes de devolver un usuario; nunca debe salir de la API.
const usuarioPublico = ({ clave, ...resto }) => resto;

// POST /api/auth/login -> recibo correo y clave; si son correctos devuelvo un token.
router.post('/auth/login', (req, res) => {
  const { correo, clave } = req.body || {};
  if (typeof correo !== 'string' || typeof clave !== 'string' || !correo.includes('@') || !clave) {
    return res.status(400).json({ error: 'Debes enviar un correo válido y una clave.' });
  }
  const usuario = db.coleccion('usuarios').find((u) => u.correo.toLowerCase() === correo.trim().toLowerCase());
  // Uso el mismo mensaje en ambos casos para no revelar si el correo existe o no.
  if (!usuario || !verificarClave(clave, usuario.clave)) {
    return res.status(401).json({ error: 'Correo o clave incorrectos.' });
  }
  res.json({ token: crearToken(usuario), usuario: usuarioPublico(usuario) });
});

// GET /api/auth/perfil -> con el token devuelvo los datos del usuario que inició sesión.
router.get('/auth/perfil', requiereSesion, (req, res) => {
  const usuario = db.buscarPorId('usuarios', req.usuario.id);
  if (!usuario) return res.status(404).json({ error: 'El usuario ya no existe.' });
  res.json(usuarioPublico(usuario));
});

// GET /api/rubros -> lista de rubros para llenar los selectores del formulario.
router.get('/rubros', (req, res) => {
  res.json({ total: db.coleccion('rubros').length, datos: db.coleccion('rubros') });
});

// GET /api/centros -> centros de acopio; si recibo lat y lng los ordeno por cercanía (geolocalización).
router.get('/centros', (req, res) => {
  const origen = leerCoordenadas(req.query);
  if (origen === 'invalidas') return res.status(400).json({ error: 'Las coordenadas lat y lng no son válidas.' });
  let datos = db.coleccion('centros').map((c) => ({
    ...c,
    disponibleQuintales: c.capacidadQuintales - c.ocupadoQuintales,
    distanciaKm: origen ? distanciaKm(origen, c) : undefined
  }));
  if (origen) datos.sort((a, b) => a.distanciaKm - b.distanciaKm);
  res.json({ total: datos.length, datos });
});

// GET /api/historial -> solo el administrador puede ver la auditoría completa de cambios.
router.get('/historial', requiereSesion, requiereRol('admin'), (req, res) => {
  let datos = [...db.coleccion('historial')];
  if (req.query.entidad) datos = datos.filter((h) => h.entidad === req.query.entidad);
  datos = datos.map((h) => ({ ...h, usuario: db.buscarPorId('usuarios', h.usuarioId)?.nombre || 'Desconocido' }))
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
  res.json({ total: datos.length, datos });
});

export default router;
