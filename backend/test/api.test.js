// Pruebas automáticas de todos los endpoints de la API (se ejecutan con: npm test).
// Levanto el servidor en un puerto libre y uso un archivo de datos temporal para no dañar los datos reales.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';

process.env.DB_FILE = path.join(os.tmpdir(), `agrovalle-test-${Date.now()}.json`);
const { default: app } = await import('../src/app.js');
const { reiniciarBase } = await import('../src/db.js');

let servidor, base;
const tokens = {};

// Pequeña ayuda para llamar a la API y recibir el código y el JSON.
async function api(metodo, ruta, { token, cuerpo } = {}) {
  const r = await fetch(base + ruta, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: cuerpo === undefined ? undefined : typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)
  });
  const texto = await r.text();
  return { status: r.status, json: texto ? JSON.parse(texto) : null };
}

const manana = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);

before(async () => {
  reiniciarBase();
  servidor = app.listen(0);
  base = `http://localhost:${servidor.address().port}`;
  for (const [rol, correo, clave] of [
    ['productor', 'productor@agrovalle.do', 'Agro2026!'],
    ['comprador', 'comprador@agrovalle.do', 'Compra2026!'],
    ['transportista', 'transportista@agrovalle.do', 'Ruta2026!'],
    ['admin', 'admin@agrovalle.do', 'Admin2026!']
  ]) {
    tokens[rol] = (await api('POST', '/api/auth/login', { cuerpo: { correo, clave } })).json.token;
  }
});
after(() => servidor.close());

test('1. POST /api/auth/login: entra con datos correctos y rechaza la clave mala', async () => {
  assert.ok(tokens.productor);
  const malo = await api('POST', '/api/auth/login', { cuerpo: { correo: 'productor@agrovalle.do', clave: 'mala' } });
  assert.equal(malo.status, 401);
  const vacio = await api('POST', '/api/auth/login', { cuerpo: {} });
  assert.equal(vacio.status, 400);
});

test('2. GET /api/auth/perfil: devuelve el usuario sin la clave y exige token', async () => {
  const r = await api('GET', '/api/auth/perfil', { token: tokens.comprador });
  assert.equal(r.status, 200);
  assert.equal(r.json.rol, 'comprador');
  assert.equal(r.json.clave, undefined);
  assert.equal((await api('GET', '/api/auth/perfil')).status, 401);
  assert.equal((await api('GET', '/api/auth/perfil', { token: 'falso.token' })).status, 401);
});

test('3. GET /api/rubros y 4. GET /api/centros (con geolocalización)', async () => {
  const rubros = await api('GET', '/api/rubros');
  assert.equal(rubros.status, 200);
  assert.ok(rubros.json.total >= 5);
  // Desde Comendador (Elías Piña), el centro más cercano debe ser el Almacén Comendador.
  const centros = await api('GET', '/api/centros?lat=18.876&lng=-71.70');
  assert.equal(centros.json.datos[0].nombre, 'Almacén Comendador');
  assert.equal((await api('GET', '/api/centros?lat=abc&lng=1')).status, 400);
});

test('5. GET /api/ofertas con filtros y 6. GET /api/ofertas/:id', async () => {
  const todas = await api('GET', '/api/ofertas');
  assert.equal(todas.status, 200);
  const filtradas = await api('GET', '/api/ofertas?rubro=habichuela&provincia=San%20Juan&estado=disponible');
  assert.ok(filtradas.json.datos.every((o) => o.rubro.includes('Habichuela')));
  const cerca = await api('GET', '/api/ofertas?lat=18.73&lng=-71.52&radioKm=10');
  assert.ok(cerca.json.datos.every((o) => o.distanciaKm <= 10));
  assert.equal((await api('GET', '/api/ofertas/1')).json.id, 1);
  assert.equal((await api('GET', '/api/ofertas/9999')).status, 404);
});

let idNueva;
test('7. POST /api/ofertas: valida datos, roles y crea la oferta', async () => {
  const datos = { rubroId: 1, centroId: 2, cantidad: 50, precioUnidad: 6000, disponibleHasta: manana, provincia: 'San Juan', municipio: 'Las Matas de Farfán' };
  assert.equal((await api('POST', '/api/ofertas', { cuerpo: datos })).status, 401);
  assert.equal((await api('POST', '/api/ofertas', { token: tokens.comprador, cuerpo: datos })).status, 403);
  const invalida = await api('POST', '/api/ofertas', { token: tokens.productor, cuerpo: { ...datos, precioUnidad: -5, provincia: 'Santiago' } });
  assert.equal(invalida.status, 400);
  assert.equal(invalida.json.detalles.length, 2);
  const r = await api('POST', '/api/ofertas', { token: tokens.productor, cuerpo: datos });
  assert.equal(r.status, 201);
  assert.equal(r.json.estado, 'disponible');
  idNueva = r.json.id;
});

test('8. PATCH /api/ofertas/:id: solo el dueño la modifica', async () => {
  const r = await api('PATCH', `/api/ofertas/${idNueva}`, { token: tokens.productor, cuerpo: { precioUnidad: 5800 } });
  assert.equal(r.status, 200);
  assert.equal(r.json.precioUnidad, 5800);
  // La oferta 3 es de otra productora (Rosa), así que Julián no la puede tocar.
  assert.equal((await api('PATCH', '/api/ofertas/3', { token: tokens.productor, cuerpo: { precioUnidad: 1 } })).status, 403);
  assert.equal((await api('PATCH', `/api/ofertas/${idNueva}`, { token: tokens.productor, cuerpo: {} })).status, 400);
});

let idPedido;
test('9. POST /api/pedidos: descuenta la cantidad y valida el inventario', async () => {
  const mucho = await api('POST', '/api/pedidos', { token: tokens.comprador, cuerpo: { ofertaId: idNueva, cantidad: 999, destino: 'Santo Domingo' } });
  assert.equal(mucho.status, 409);
  const r = await api('POST', '/api/pedidos', { token: tokens.comprador, cuerpo: { ofertaId: idNueva, cantidad: 20, destino: 'Santo Domingo Este' } });
  assert.equal(r.status, 201);
  assert.equal(r.json.total, 20 * 5800);
  idPedido = r.json.id;
  assert.equal((await api('GET', `/api/ofertas/${idNueva}`)).json.cantidad, 30);
});

test('10. GET /api/pedidos y 11. PATCH /api/pedidos/:id (confirmar crea transporte)', async () => {
  const mios = await api('GET', '/api/pedidos', { token: tokens.comprador });
  assert.ok(mios.json.datos.some((p) => p.id === idPedido));
  assert.equal((await api('PATCH', `/api/pedidos/${idPedido}`, { token: tokens.comprador, cuerpo: { estado: 'confirmado' } })).status, 403);
  assert.equal((await api('PATCH', `/api/pedidos/${idPedido}`, { token: tokens.productor, cuerpo: { estado: 'volando' } })).status, 400);
  const r = await api('PATCH', `/api/pedidos/${idPedido}`, { token: tokens.productor, cuerpo: { estado: 'confirmado' } });
  assert.equal(r.status, 200);
  assert.equal(r.json.estado, 'confirmado');
});

test('12. DELETE /api/ofertas/:id: no borra si hay pedidos activos', async () => {
  assert.equal((await api('DELETE', `/api/ofertas/${idNueva}`, { token: tokens.productor })).status, 409);
  const otra = await api('POST', '/api/ofertas', { token: tokens.productor, cuerpo: { rubroId: 2, cantidad: 5, precioUnidad: 100, disponibleHasta: manana, provincia: 'Elías Piña', municipio: 'Comendador' } });
  assert.equal((await api('DELETE', `/api/ofertas/${otra.json.id}`, { token: tokens.productor })).status, 204);
  assert.equal((await api('GET', `/api/ofertas/${otra.json.id}`)).status, 404);
});

test('13. GET /api/transportes y 14. PATCH /api/transportes/:id: ciclo completo de la carga', async () => {
  const libres = await api('GET', '/api/transportes?estado=sin_asignar', { token: tokens.transportista });
  const t = libres.json.datos.find((x) => x.pedidoId === idPedido);
  assert.ok(t, 'Al confirmar el pedido se debe crear un transporte');
  for (const estado of ['asignado', 'en_ruta', 'entregado']) {
    const r = await api('PATCH', `/api/transportes/${t.id}`, { token: tokens.transportista, cuerpo: { estado } });
    assert.equal(r.status, 200);
  }
  const pedido = (await api('GET', '/api/pedidos', { token: tokens.comprador })).json.datos.find((p) => p.id === idPedido);
  assert.equal(pedido.estado, 'entregado');
});

test('15. GET /api/historial: solo para administración', async () => {
  assert.equal((await api('GET', '/api/historial', { token: tokens.comprador })).status, 403);
  const r = await api('GET', '/api/historial?entidad=pedido', { token: tokens.admin });
  assert.equal(r.status, 200);
  assert.ok(r.json.datos.some((h) => h.entidadId === idPedido && h.accion === 'entregado'));
});

test('Foto de la oferta: guarda una imagen válida, la sirve y rechaza archivos que no son imagen', async () => {
  // Uso un PNG de 1x1 píxel como foto de prueba.
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const datos = { rubroId: 4, cantidad: 10, precioUnidad: 1500, disponibleHasta: manana, provincia: 'San Juan', municipio: 'El Cercado', imagen: png };
  const r = await api('POST', '/api/ofertas', { token: tokens.productor, cuerpo: datos });
  assert.equal(r.status, 201);
  assert.match(r.json.imagenUrl, /^\/uploads\/ofertas\/oferta-\d+-\d+\.png$/);
  assert.equal((await fetch(base + r.json.imagenUrl)).status, 200);
  const mala = await api('PATCH', `/api/ofertas/${r.json.id}`, { token: tokens.productor, cuerpo: { imagen: 'data:text/plain;base64,aG9sYQ==' } });
  assert.equal(mala.status, 400);
  const sinFoto = await api('PATCH', `/api/ofertas/${r.json.id}`, { token: tokens.productor, cuerpo: { imagen: null } });
  assert.equal(sinFoto.json.imagenUrl, null);
});

test('Errores generales: ruta inexistente (404) y JSON mal formado (400)', async () => {
  assert.equal((await api('GET', '/api/no-existe')).status, 404);
  const r = await api('POST', '/api/auth/login', { cuerpo: '{malo' });
  assert.equal(r.status, 400);
});
