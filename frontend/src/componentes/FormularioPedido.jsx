// <FormularioPedido>: el comprador indica cuánto quiere de una oferta y dónde la necesita.
// Calculo el total en vivo con el estado, sin recargar la página.
import { useState, useEffect, useRef } from 'react';
import { Campo } from './Comunes.jsx';
import { pesos } from '../api.js';

export default function FormularioPedido({ oferta, onConfirmar, onCancelar }) {
  const [cantidad, setCantidad] = useState(Math.min(10, oferta.cantidad));
  const [destino, setDestino] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const primerCampo = useRef(null);

  // Cuando se abre el formulario, muevo el foco al primer campo para que el teclado siga el flujo.
  useEffect(() => { primerCampo.current?.focus(); }, []);

  const total = (Number(cantidad) || 0) * oferta.precioUnidad;

  async function enviar(e) {
    e.preventDefault();
    if (!cantidad || cantidad <= 0 || cantidad > oferta.cantidad) return setError(`La cantidad debe estar entre 1 y ${oferta.cantidad}.`);
    if (!destino.trim()) return setError('Escribe el lugar donde quieres recibir la mercancía.');
    setError('');
    setEnviando(true);
    try {
      await onConfirmar({ ofertaId: oferta.id, cantidad: Number(cantidad), destino });
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="modal-fondo" role="presentation" onKeyDown={(e) => e.key === 'Escape' && onCancelar()}>
      <form className="modal tarjeta" role="dialog" aria-modal="true" aria-labelledby="titulo-pedido" onSubmit={enviar} noValidate>
        <h3 id="titulo-pedido">Pedido de {oferta.rubro}</h3>
        <p>De <strong>{oferta.productor?.nombre}</strong> · {oferta.municipio} · {pesos(oferta.precioUnidad)} por {oferta.unidad}</p>
        {error && <p className="estado estado-error" role="alert">{error}</p>}
        <Campo id="p-cantidad" etiqueta={`Cantidad (${oferta.unidad}) — máximo ${oferta.cantidad}`}>
          <input ref={primerCampo} id="p-cantidad" type="number" min="1" max={oferta.cantidad} value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
        </Campo>
        <Campo id="p-destino" etiqueta="Lugar de entrega">
          <input id="p-destino" type="text" placeholder="Ej. Colmado La Esperanza, Santo Domingo Este" value={destino} onChange={(e) => setDestino(e.target.value)} autoComplete="street-address" />
        </Campo>
        <p className="total" aria-live="polite">Total estimado: <strong>{pesos(total)}</strong></p>
        <div className="acciones">
          <button type="submit" className="boton-principal" disabled={enviando}>{enviando ? 'Enviando…' : 'Confirmar pedido'}</button>
          <button type="button" className="boton-secundario" onClick={onCancelar}>Cancelar</button>
        </div>
      </form>
    </div>
  );
}
