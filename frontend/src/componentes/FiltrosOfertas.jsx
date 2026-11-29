// <FiltrosOfertas>: formulario de búsqueda. No guardo estado propio: recibo los filtros
// por props y aviso al padre (App) cada vez que el usuario cambia algo.
export default function FiltrosOfertas({ filtros, onCambiar, rubros, ubicacion, onUbicar, onQuitarUbicacion, buscandoUbicacion }) {
  const cambiar = (e) => onCambiar({ ...filtros, [e.target.name]: e.target.value });

  return (
    <form className="filtros" role="search" aria-label="Buscar ofertas de cosecha" onSubmit={(e) => e.preventDefault()}>
      <div className="campo">
        <label htmlFor="f-rubro">Rubro</label>
        <select id="f-rubro" name="rubro" value={filtros.rubro} onChange={cambiar}>
          <option value="">Todos los rubros</option>
          {rubros.map((r) => <option key={r.id} value={r.nombre}>{r.nombre}</option>)}
        </select>
      </div>
      <div className="campo">
        <label htmlFor="f-provincia">Provincia</label>
        <select id="f-provincia" name="provincia" value={filtros.provincia} onChange={cambiar}>
          <option value="">San Juan y Elías Piña</option>
          <option value="San Juan">San Juan</option>
          <option value="Elías Piña">Elías Piña</option>
        </select>
      </div>
      <div className="campo">
        <label htmlFor="f-precio">Precio máximo (RD$)</label>
        <input id="f-precio" name="precioMax" type="number" min="0" inputMode="numeric" placeholder="Ej. 2000" value={filtros.precioMax} onChange={cambiar} />
      </div>
      <div className="campo">
        <label htmlFor="f-cantidad">Cantidad mínima</label>
        <input id="f-cantidad" name="cantidadMin" type="number" min="0" inputMode="numeric" placeholder="Ej. 50" value={filtros.cantidadMin} onChange={cambiar} />
      </div>
      <div className="campo">
        <label htmlFor="f-estado">Estado</label>
        <select id="f-estado" name="estado" value={filtros.estado} onChange={cambiar}>
          <option value="disponible">Solo disponibles</option>
          <option value="">Todas</option>
          <option value="agotada">Agotadas</option>
        </select>
      </div>
      <div className="campo campo-ubicacion">
        <span className="etiqueta">Cercanía</span>
        {ubicacion ? (
          <div className="fila">
            <label htmlFor="f-radio" className="solo-lector">Radio de búsqueda</label>
            <select id="f-radio" name="radioKm" value={filtros.radioKm} onChange={cambiar}>
              <option value="">Cualquier distancia</option>
              <option value="10">A menos de 10 km</option>
              <option value="25">A menos de 25 km</option>
              <option value="50">A menos de 50 km</option>
            </select>
            <button type="button" className="boton-secundario boton-pequeno" onClick={onQuitarUbicacion}>Quitar</button>
          </div>
        ) : (
          <button type="button" className="boton-secundario" onClick={onUbicar} disabled={buscandoUbicacion}>
            {buscandoUbicacion ? 'Ubicando…' : '📍 Usar mi ubicación'}
          </button>
        )}
      </div>
    </form>
  );
}
