// Aquí manejo la autenticación y el control de acceso de la API.
// Uso solo el módulo crypto de Node: las claves se guardan cifradas con scrypt
// y el token es un texto firmado con HMAC, así nadie puede falsificarlo sin conocer el secreto.
import crypto from 'node:crypto';

// En producción leo el secreto de una variable de entorno; el valor por defecto es solo para desarrollo.
const SECRETO = process.env.JWT_SECRET || 'agrovalle-secreto-de-desarrollo';
const DURACION_MS = 8 * 60 * 60 * 1000; // El token dura 8 horas.

// Convierto la clave en un hash con sal aleatoria; nunca guardo la clave en texto plano.
export function hashClave(clave) {
  const sal = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(clave, sal, 32).toString('hex');
  return `${sal}:${hash}`;
}

// Comparo la clave que escribe el usuario con el hash guardado, de forma segura contra ataques de tiempo.
export function verificarClave(clave, guardada) {
  const [sal, hash] = String(guardada).split(':');
  if (!sal || !hash) return false;
  const calculado = crypto.scryptSync(String(clave), sal, 32);
  return crypto.timingSafeEqual(calculado, Buffer.from(hash, 'hex'));
}

// Creo el token con el id, el rol y la fecha de vencimiento del usuario.
export function crearToken(usuario) {
  const carga = Buffer.from(JSON.stringify({ id: usuario.id, rol: usuario.rol, exp: Date.now() + DURACION_MS })).toString('base64url');
  const firma = crypto.createHmac('sha256', SECRETO).update(carga).digest('base64url');
  return `${carga}.${firma}`;
}

// Leo el token, reviso que la firma coincida y que no esté vencido.
export function leerToken(token) {
  const [carga, firma] = String(token).split('.');
  if (!carga || !firma) return null;
  const esperada = crypto.createHmac('sha256', SECRETO).update(carga).digest('base64url');
  if (firma.length !== esperada.length || !crypto.timingSafeEqual(Buffer.from(firma), Buffer.from(esperada))) return null;
  // Si el contenido no se puede leer o ya venció, trato el token como inválido.
  try {
    const datos = JSON.parse(Buffer.from(carga, 'base64url').toString());
    return datos.exp > Date.now() ? datos : null;
  } catch {
    return null;
  }
}

// Middleware: exijo el encabezado "Authorization: Bearer <token>" en las rutas protegidas.
export function requiereSesion(req, res, next) {
  const encabezado = req.headers.authorization || '';
  const token = encabezado.startsWith('Bearer ') ? encabezado.slice(7) : null;
  const sesion = token ? leerToken(token) : null;
  if (!sesion) {
    return res.status(401).json({ error: 'Debes iniciar sesión para realizar esta acción.' });
  }
  req.usuario = sesion;
  next();
}

// Middleware: además de la sesión, compruebo que el rol del usuario tenga permiso.
export function requiereRol(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.usuario.rol) && req.usuario.rol !== 'admin') {
      return res.status(403).json({ error: `Esta acción solo la puede hacer un usuario con rol: ${roles.join(' o ')}.` });
    }
    next();
  };
}
