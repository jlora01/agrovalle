// <FormularioOferta>: lo uso tanto para publicar una cosecha nueva como para editar una existente.
// Valido en el navegador antes de enviar y también muestro los errores que devuelva la API.
import { useState } from 'react';
import { Campo } from './Comunes.jsx';
import { comprimirImagen } from '../api.js';

const MUNICIPIOS = {
  'San Juan': ['San Juan de la Maguana', 'Las Matas de Farfán', 'El Cercado', 'Vallejuelo', 'Bohechío', 'Juan de Herrera', 'Las Charcas de María Nova'],
  'Elías Piña': ['Comendador', 'Hondo Valle', 'Pedro Santana', 'Bánica', 'El Llano', 'Juan Santiago']
};

// Calculo la fecha de mañana como valor por defecto para "disponible hasta".
const manana = () => new Date(Date.now() + 86400000).toISOString().slice(0, 10);

export default function FormularioOferta({ rubros, centros, inicial, onGuardar, onCancelar }) {
  // Guardo los valores del formulario en el estado; si estoy editando, parto de la oferta recibida.
  const [valores, setValores] = useState(() => ({
    rubroId: inicial?.rubroId ?? '',
    cantidad: inicial?.cantidad ?? '',
    precioUnidad: inicial?.precioUnidad ?? '',
    disponibleHasta: inicial?.disponibleHasta ?? manana(),
    provincia: inicial?.provincia ?? 'San Juan',
    municipio: inicial?.municipio ?? 'San Juan de la Maguana',
    centroId: inicial?.centroId ?? '',
    descripcion: inicial?.descripcion ?? ''
  }));
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState('');
  // Foto de la cosecha: "vista" es lo que muestro en pantalla; "imagen" es lo que envío a la API
  // (undefined = no cambia, una data URL = foto nueva, null = quitar la foto).
  const [vista, setVista] = useState(inicial?.imagenUrl || null);
  const [imagen, setImagen] = useState(undefined);
  const [procesandoFoto, setProcesandoFoto] = useState(false);

  async function elegirFoto(e) {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    setProcesandoFoto(true);
    setErrores((prev) => ({ ...prev, imagen: undefined }));
    try {
      const dataUrl = await comprimirImagen(archivo);
      setImagen(dataUrl);
      setVista(dataUrl);
    } catch (err) {
      setErrores((prev) => ({ ...prev, imagen: err.message }));
    } finally {
      setProcesandoFoto(false);
    }
  }

  function quitarFoto() {
    setVista(null);
    setImagen(inicial?.imagenUrl ? null : undefined);
  }

  const cambiar = (e) => {
    const { name, value } = e.target;
    // Si cambia la provincia, pongo el primer municipio de esa provincia para que no quede uno incorrecto.
    if (name === 'provincia') setValores({ ...valores, provincia: value, municipio: MUNICIPIOS[value][0] });
    else setValores({ ...valores, [name]: value });
  };

  // Hago la misma validación básica que la API para darle respuesta inmediata al usuario.
  function validar() {
    const e = {};
    if (!valores.rubroId) e.rubroId = 'Selecciona el rubro que vas a ofrecer.';
    if (valores.cantidad === '' || Number(valores.cantidad) < 0) e.cantidad = 'Escribe una cantidad válida (0 o más).';
    if (!valores.precioUnidad || Number(valores.precioUnidad) <= 0) e.precioUnidad = 'El precio debe ser mayor que cero.';
    if (!valores.disponibleHasta || valores.disponibleHasta < new Date().toISOString().slice(0, 10)) e.disponibleHasta = 'La fecha no puede estar en el pasado.';
    if (valores.descripcion.length > 300) e.descripcion = 'Máximo 300 caracteres.';
    return e;
  }

  async function enviar(evento) {
    evento.preventDefault();
    const e = validar();
    setErrores(e);
    setErrorGeneral('');
    if (Object.keys(e).length) {
      // Llevo el foco al primer campo con error para quien navega con teclado o lector de pantalla.
      document.getElementById(`o-${Object.keys(e)[0]}`)?.focus();
      return;
    }
    setEnviando(true);
    try {
      await onGuardar({
        rubroId: Number(valores.rubroId),
        cantidad: Number(valores.cantidad),
        precioUnidad: Number(valores.precioUnidad),
        disponibleHasta: valores.disponibleHasta,
        provincia: valores.provincia,
        municipio: valores.municipio,
        centroId: valores.centroId ? Number(valores.centroId) : null,
        descripcion: valores.descripcion,
        // Solo envío la imagen si el productor la cambió o la quitó.
        ...(imagen !== undefined ? { imagen } : {})
      });
    } catch (err) {
      // Si la API rechaza los datos, coloco cada mensaje debajo de su campo.
      const deApi = Object.fromEntries((err.detalles || []).map((d) => [d.campo, d.mensaje]));
      setErrores(deApi);
      setErrorGeneral(err.message);
    } finally {
      setEnviando(false);
    }
  }

  const ariaCampo = (campo) => ({ 'aria-invalid': Boolean(errores[campo]), 'aria-describedby': errores[campo] ? `o-${campo}-error` : undefined });

  return (
    <form className="formulario tarjeta" onSubmit={enviar} noValidate aria-labelledby="titulo-form-oferta">
      <h3 id="titulo-form-oferta">{inicial ? 'Editar oferta' : 'Publicar disponibilidad de cosecha'}</h3>
      {errorGeneral && <p className="estado estado-error" role="alert">{errorGeneral}</p>}
      <div className="rejilla-form">
        <Campo id="o-rubroId" etiqueta="Rubro *" error={errores.rubroId}>
          <select id="o-rubroId" name="rubroId" value={valores.rubroId} onChange={cambiar} required {...ariaCampo('rubroId')}>
            <option value="">Selecciona…</option>
            {rubros.map((r) => <option key={r.id} value={r.id}>{r.nombre} (por {r.unidad})</option>)}
          </select>
        </Campo>
        <Campo id="o-cantidad" etiqueta="Cantidad disponible *" error={errores.cantidad}>
          <input id="o-cantidad" name="cantidad" type="number" min="0" inputMode="numeric" value={valores.cantidad} onChange={cambiar} required {...ariaCampo('cantidad')} />
        </Campo>
        <Campo id="o-precioUnidad" etiqueta="Precio por unidad (RD$) *" error={errores.precioUnidad}>
          <input id="o-precioUnidad" name="precioUnidad" type="number" min="1" inputMode="numeric" value={valores.precioUnidad} onChange={cambiar} required {...ariaCampo('precioUnidad')} />
        </Campo>
        <Campo id="o-disponibleHasta" etiqueta="Disponible hasta *" error={errores.disponibleHasta}>
          <input id="o-disponibleHasta" name="disponibleHasta" type="date" min={new Date().toISOString().slice(0, 10)} value={valores.disponibleHasta} onChange={cambiar} required {...ariaCampo('disponibleHasta')} />
        </Campo>
        <Campo id="o-provincia" etiqueta="Provincia *" error={errores.provincia}>
          <select id="o-provincia" name="provincia" value={valores.provincia} onChange={cambiar}>
            {Object.keys(MUNICIPIOS).map((p) => <option key={p}>{p}</option>)}
          </select>
        </Campo>
        <Campo id="o-municipio" etiqueta="Municipio *" error={errores.municipio}>
          <select id="o-municipio" name="municipio" value={valores.municipio} onChange={cambiar}>
            {MUNICIPIOS[valores.provincia].map((m) => <option key={m}>{m}</option>)}
          </select>
        </Campo>
        <Campo id="o-centroId" etiqueta="Centro de acopio" ayuda="Dónde se puede recoger o consolidar la carga." error={errores.centroId}>
          <select id="o-centroId" name="centroId" value={valores.centroId ?? ''} onChange={cambiar} aria-describedby="o-centroId-ayuda">
            <option value="">Recogida en la finca</option>
            {centros.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </Campo>
        <Campo id="o-descripcion" etiqueta="Descripción" ayuda={`${valores.descripcion.length}/300 caracteres`} error={errores.descripcion}>
          <textarea id="o-descripcion" name="descripcion" rows="3" maxLength="300" value={valores.descripcion} onChange={cambiar} {...ariaCampo('descripcion')} />
        </Campo>
      </div>
      <Campo id="o-imagen" etiqueta="Foto de la cosecha (opcional)" ayuda="JPG, PNG o WebP. La reduzco automáticamente para que suba rápido." error={errores.imagen}>
        <div className="selector-foto">
          {vista ? (
            <img src={vista} alt="Vista previa de la foto de la cosecha" className="foto-previa" />
          ) : (
            <div className="foto-vacia" aria-hidden="true">📷</div>
          )}
          <div className="selector-foto-acciones">
            <input id="o-imagen" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={elegirFoto} aria-describedby={errores.imagen ? 'o-imagen-error' : 'o-imagen-ayuda'} />
            {procesandoFoto && <span role="status">Preparando la foto…</span>}
            {vista && <button type="button" className="boton-peligro boton-pequeno" onClick={quitarFoto}>Quitar foto</button>}
          </div>
        </div>
      </Campo>
      <div className="acciones">
        <button type="submit" className="boton-principal" disabled={enviando || procesandoFoto}>{enviando ? 'Guardando…' : inicial ? 'Guardar cambios' : 'Publicar oferta'}</button>
        <button type="button" className="boton-secundario" onClick={onCancelar}>Cancelar</button>
      </div>
    </form>
  );
}
