// Aquí agrupo componentes pequeños y reutilizables que uso en toda la aplicación.

// <EstadoCarga>: muestro "cargando", el error con un botón para reintentar, o un mensaje si no hay datos.
// Si todo está bien, dibujo lo que viene dentro (children).
export function EstadoCarga({ cargando, error, vacio, mensajeVacio = 'No hay datos para mostrar.', onReintentar, children }) {
  if (cargando) {
    return <p className="estado estado-cargando" role="status" aria-live="polite"><span className="spinner" aria-hidden="true" /> Cargando información…</p>;
  }
  if (error) {
    return (
      <div className="estado estado-error" role="alert">
        <p>⚠️ {error}</p>
        {onReintentar && <button type="button" className="boton-secundario" onClick={onReintentar}>Reintentar</button>}
      </div>
    );
  }
  if (vacio) return <p className="estado estado-vacio">{mensajeVacio}</p>;
  return children;
}

// <Insignia>: etiqueta de color para los estados (disponible, pendiente, en ruta...).
// Además del color pongo el texto, para que no dependa solo del color (accesibilidad).
const NOMBRES = {
  disponible: 'Disponible', agotada: 'Agotada', vencida: 'Vencida',
  pendiente: 'Pendiente', confirmado: 'Confirmado', cancelado: 'Cancelado', entregado: 'Entregado',
  sin_asignar: 'Sin asignar', asignado: 'Asignado', en_ruta: 'En ruta'
};
export function Insignia({ estado }) {
  return <span className={`insignia insignia-${estado}`}>{NOMBRES[estado] || estado}</span>;
}

// <Aviso>: mensaje temporal de éxito o error después de una acción. Uso aria-live para que
// los lectores de pantalla lo anuncien sin mover el foco.
export function Aviso({ aviso, onCerrar }) {
  if (!aviso) return null;
  return (
    <div className={`aviso aviso-${aviso.tipo}`} role={aviso.tipo === 'error' ? 'alert' : 'status'} aria-live="polite">
      <span>{aviso.texto}</span>
      <button type="button" onClick={onCerrar} aria-label="Cerrar mensaje">×</button>
    </div>
  );
}

// <Campo>: envoltura de un campo de formulario con su etiqueta y su mensaje de error asociado.
export function Campo({ id, etiqueta, error, ayuda, children }) {
  return (
    <div className={`campo ${error ? 'campo-con-error' : ''}`}>
      <label htmlFor={id}>{etiqueta}</label>
      {children}
      {ayuda && !error && <small id={`${id}-ayuda`} className="ayuda">{ayuda}</small>}
      {error && <small id={`${id}-error`} className="error-campo" role="alert">{error}</small>}
    </div>
  );
}
