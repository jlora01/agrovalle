// <Acceso>: formulario de inicio de sesión contra POST /api/auth/login.
import { useState } from 'react';
import { Campo } from './Comunes.jsx';
import { llamarApi } from '../api.js';

// Dejo visibles las cuentas de demostración para la presentación en clase.
const DEMO = [
  { rol: 'Productor', correo: 'productor@agrovalle.do', clave: 'Agro2026!' },
  { rol: 'Comprador', correo: 'comprador@agrovalle.do', clave: 'Compra2026!' },
  { rol: 'Transportista', correo: 'transportista@agrovalle.do', clave: 'Ruta2026!' },
  { rol: 'Administración', correo: 'admin@agrovalle.do', clave: 'Admin2026!' }
];

export default function Acceso({ onEntrar }) {
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function entrar(e, datos = { correo, clave }) {
    e?.preventDefault();
    if (!datos.correo.includes('@') || !datos.clave) return setError('Escribe tu correo y tu clave.');
    setError('');
    setEnviando(true);
    try {
      const respuesta = await llamarApi('/auth/login', { metodo: 'POST', cuerpo: datos });
      onEntrar(respuesta);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="contenedor seccion acceso" aria-labelledby="titulo-acceso">
      <form className="formulario tarjeta" onSubmit={entrar} noValidate>
        <h2 id="titulo-acceso">Iniciar sesión</h2>
        <p>Cada actor de la red entra con su cuenta y ve solo lo que le corresponde.</p>
        {error && <p className="estado estado-error" role="alert">{error}</p>}
        <Campo id="a-correo" etiqueta="Correo electrónico">
          <input id="a-correo" type="email" autoComplete="username" value={correo} onChange={(e) => setCorreo(e.target.value)} required />
        </Campo>
        <Campo id="a-clave" etiqueta="Clave">
          <input id="a-clave" type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} required />
        </Campo>
        <button type="submit" className="boton-principal ancho" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </form>
      <aside className="tarjeta demo" aria-labelledby="titulo-demo">
        <h3 id="titulo-demo">Cuentas de demostración</h3>
        <ul>
          {DEMO.map((d) => (
            <li key={d.correo}>
              <button type="button" className="boton-secundario ancho" onClick={(e) => entrar(e, d)}>Entrar como {d.rol}</button>
              <small>{d.correo} · {d.clave}</small>
            </li>
          ))}
        </ul>
      </aside>
    </section>
  );
}
