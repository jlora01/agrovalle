// <Encabezado>: logo, menú de navegación y datos de la sesión.
// Recibo por props la sección activa y las funciones para cambiar de sección o cerrar sesión.
import { useState } from 'react';

const ROLES = { productor: '🧑‍🌾 Productor', comprador: '🛒 Comprador', transportista: '🚚 Transportista', admin: '🛠️ Administración' };

export default function Encabezado({ secciones, seccion, onCambiar, usuario, onSalir }) {
  // Guardo si el menú está abierto en pantallas pequeñas.
  const [abierto, setAbierto] = useState(false);

  const ir = (id) => { onCambiar(id); setAbierto(false); };

  return (
    <header className="encabezado">
      <div className="contenedor barra">
        <button type="button" className="logo-boton" onClick={() => ir('inicio')} aria-label="AgroValle, ir al inicio">
          <img src="/imagenes/logo-horizontal.png" alt="" className="logo-img" />
        </button>
        <button
          type="button" className="menu-movil" aria-expanded={abierto} aria-controls="menu-principal"
          onClick={() => setAbierto(!abierto)}
        >
          ☰ <span className="solo-lector">Abrir menú</span>
        </button>
        <nav aria-label="Navegación principal" id="menu-principal" className={abierto ? 'abierto' : ''}>
          <ul>
            {secciones.map((s) => (
              <li key={s.id}>
                <button type="button" className={`enlace-nav ${seccion === s.id ? 'activo' : ''}`} aria-current={seccion === s.id ? 'page' : undefined} onClick={() => ir(s.id)}>
                  {s.titulo}
                </button>
              </li>
            ))}
            <li>
              {usuario ? (
                <div className="sesion">
                  <span className="sesion-nombre" title={usuario.nombre}>{ROLES[usuario.rol]} · {usuario.nombre.split(' ')[0]}</span>
                  <button type="button" className="boton-secundario boton-pequeno" onClick={onSalir}>Salir</button>
                </div>
              ) : (
                <button type="button" className="boton-principal" onClick={() => ir('acceso')}>Iniciar sesión</button>
              )}
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
