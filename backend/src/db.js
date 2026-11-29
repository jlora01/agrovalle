// Este es mi módulo de persistencia.
// Decidí guardar los datos en un archivo JSON (data/agrovalle.json) porque es fácil de revisar,
// no necesita instalar un motor de base de datos y los datos sobreviven cuando reinicio el servidor.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { crearDatosIniciales } from './seed.js';

const carpeta = path.dirname(fileURLToPath(import.meta.url));
// Permito cambiar el archivo con una variable de entorno; lo uso en las pruebas para no tocar los datos reales.
const ARCHIVO = process.env.DB_FILE || path.join(carpeta, '..', 'data', 'agrovalle.json');

let datos = null;

// Cargo el archivo una sola vez y lo mantengo en memoria; si no existe, lo creo con los datos iniciales.
function cargar() {
  if (datos) return datos;
  if (fs.existsSync(ARCHIVO)) {
    datos = JSON.parse(fs.readFileSync(ARCHIVO, 'utf8'));
  } else {
    datos = crearDatosIniciales();
    guardar();
  }
  return datos;
}

// Cada vez que algo cambia, escribo el archivo completo. Uso un archivo temporal y luego lo renombro
// para que, si el proceso se cae a mitad de la escritura, el JSON no quede dañado.
export function guardar() {
  fs.mkdirSync(path.dirname(ARCHIVO), { recursive: true });
  const temporal = ARCHIVO + '.tmp';
  fs.writeFileSync(temporal, JSON.stringify(datos, null, 2));
  fs.renameSync(temporal, ARCHIVO);
}

// Devuelvo la lista de una colección (ofertas, pedidos, etc.).
export function coleccion(nombre) {
  return cargar()[nombre];
}

// Busco un registro por su id dentro de una colección.
export function buscarPorId(nombre, id) {
  return coleccion(nombre).find((x) => x.id === Number(id));
}

// Inserto un registro nuevo con el siguiente id disponible y lo guardo.
export function insertar(nombre, registro) {
  const db = cargar();
  db.secuencias[nombre] = (db.secuencias[nombre] || 0) + 1;
  const nuevo = { id: db.secuencias[nombre], ...registro };
  db[nombre].push(nuevo);
  guardar();
  return nuevo;
}

// Actualizo solo los campos que me pasan (comportamiento de PATCH).
export function actualizar(nombre, id, cambios) {
  const registro = buscarPorId(nombre, id);
  if (!registro) return null;
  Object.assign(registro, cambios);
  guardar();
  return registro;
}

// Elimino un registro y digo si de verdad existía.
export function eliminar(nombre, id) {
  const lista = coleccion(nombre);
  const indice = lista.findIndex((x) => x.id === Number(id));
  if (indice === -1) return false;
  lista.splice(indice, 1);
  guardar();
  return true;
}

// Registro cada acción importante en el historial para poder auditar qué pasó y quién lo hizo.
export function registrarHistorial(entidad, entidadId, accion, usuarioId) {
  return insertar('historial', { entidad, entidadId, accion, usuarioId, fecha: new Date().toISOString() });
}

// Vuelvo a los datos de ejemplo (lo uso con "npm run seed" y en las pruebas).
export function reiniciarBase() {
  datos = crearDatosIniciales();
  guardar();
}
