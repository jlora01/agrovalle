// Aquí armo la aplicación Express: middlewares, rutas y manejo de errores.
// La separo de server.js para poder usarla en las pruebas sin abrir un puerto fijo.
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import general from './rutas/general.js';
import ofertas from './rutas/ofertas.js';
import { pedidos, transportes } from './rutas/pedidos.js';

const app = express();

// Permito que el frontend de React (en otro puerto o dominio) consuma la API.
app.use(cors());
// Leo el cuerpo de las solicitudes en JSON, con un límite para evitar envíos enormes.
app.use(express.json({ limit: '1mb' })); // 1 MB para que quepa la foto de la oferta en base64.

// Sirvo las fotos de las ofertas que suben los productores.
app.use('/uploads', express.static(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'uploads'), { maxAge: '7d' }));

// Ruta de bienvenida que sirve como documentación rápida de la API.
app.get('/api', (req, res) => {
  res.json({
    nombre: 'API REST AgroValle',
    version: '1.0.0',
    descripcion: 'Conecta productores, compradores, transportistas y centros de acopio de la región El Valle.',
    endpoints: [
      'POST /api/auth/login', 'GET /api/auth/perfil', 'GET /api/rubros', 'GET /api/centros',
      'GET /api/ofertas', 'GET /api/ofertas/:id', 'POST /api/ofertas', 'PATCH /api/ofertas/:id', 'DELETE /api/ofertas/:id',
      'GET /api/pedidos', 'POST /api/pedidos', 'PATCH /api/pedidos/:id',
      'GET /api/transportes', 'PATCH /api/transportes/:id', 'GET /api/historial'
    ]
  });
});

app.use('/api', general);
app.use('/api/ofertas', ofertas);
app.use('/api/pedidos', pedidos);
app.use('/api/transportes', transportes);

// Manejo aquí la imagen demasiado grande para responder con un mensaje claro.
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'La solicitud es demasiado grande. La foto debe pesar menos de 600 KB.' });
  next(err);
});

// Cualquier ruta de la API que no exista responde 404 en JSON, no con una página HTML.
app.use('/api', (req, res) => {
  res.status(404).json({ error: `La ruta ${req.method} ${req.originalUrl} no existe en la API.` });
});

// Si ya compilé el frontend (npm run build), lo sirvo desde aquí para desplegar todo en un solo servidor.
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'frontend', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

// Manejo central de errores: JSON mal formado responde 400; cualquier otro fallo, 500.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la solicitud no es un JSON válido.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Ocurrió un error interno en el servidor.' });
});

export default app;
