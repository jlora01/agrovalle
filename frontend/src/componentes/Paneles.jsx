// Paneles que dependen del rol de quien inició sesión: pedidos, transportes e historial.
// Cada uno carga sus datos con useEffect y actualiza la lista sin recargar la página.
import { useEffect, useState, useCallback } from 'react';
import { EstadoCarga, Insignia } from './Comunes.jsx';
import { llamarApi, pesos, fecha } from '../api.js';

// Hook propio: lo reutilizo en los tres paneles para cargar una ruta protegida con su estado de carga y error.
function useDatosProtegidos(ruta, token) {
  const [datos, setDatos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      setDatos((await llamarApi(ruta, { token })).datos);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, [ruta, token]);
  useEffect(() => { cargar(); }, [cargar]);
  return { datos, cargando, error, cargar };
}

// <PanelPedidos>: el comprador ve sus pedidos; el productor ve los que le hicieron y los confirma.
export function PanelPedidos({ token, usuario, onAviso }) {
  const { datos, cargando, error, cargar } = useDatosProtegidos('/pedidos', token);

  async function cambiarEstado(pedido, estado) {
    try {
      await llamarApi(`/pedidos/${pedido.id}`, { metodo: 'PATCH', cuerpo: { estado }, token });
      onAviso({ tipo: 'exito', texto: estado === 'confirmado' ? `Pedido #${pedido.id} confirmado. Ya está disponible para los transportistas.` : `Pedido #${pedido.id} ${estado}.` });
      cargar();
    } catch (err) {
      onAviso({ tipo: 'error', texto: err.message });
    }
  }

  return (
    <section className="contenedor seccion" aria-labelledby="titulo-pedidos">
      <h2 id="titulo-pedidos">{usuario.rol === 'productor' ? 'Pedidos recibidos' : 'Mis pedidos'}</h2>
      <EstadoCarga cargando={cargando} error={error} onReintentar={cargar} vacio={!datos.length} mensajeVacio="Todavía no hay pedidos. Busca una oferta y haz tu primer pedido.">
        <div className="tabla-adaptable">
          <table>
            <caption className="solo-lector">Listado de pedidos con su estado y acciones</caption>
            <thead>
              <tr><th scope="col">#</th><th scope="col">Rubro</th><th scope="col">Cantidad</th><th scope="col">Total</th><th scope="col">{usuario.rol === 'productor' ? 'Comprador' : 'Productor'}</th><th scope="col">Destino</th><th scope="col">Fecha</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr>
            </thead>
            <tbody>
              {datos.map((p) => (
                <tr key={p.id}>
                  <td data-titulo="#">{p.id}</td>
                  <td data-titulo="Rubro">{p.oferta?.rubro ?? '—'}</td>
                  <td data-titulo="Cantidad">{p.cantidad} {p.oferta?.unidad}</td>
                  <td data-titulo="Total">{pesos(p.total)}</td>
                  <td data-titulo={usuario.rol === 'productor' ? 'Comprador' : 'Productor'}>{usuario.rol === 'productor' ? p.comprador?.nombre : p.oferta?.productor?.nombre}</td>
                  <td data-titulo="Destino">{p.destino}</td>
                  <td data-titulo="Fecha">{fecha(p.creadoEn)}</td>
                  <td data-titulo="Estado"><Insignia estado={p.estado} /></td>
                  <td data-titulo="Acciones" className="acciones-tabla">
                    {usuario.rol !== 'comprador' && p.estado === 'pendiente' && (
                      <button type="button" className="boton-principal boton-pequeno" onClick={() => cambiarEstado(p, 'confirmado')}>Confirmar</button>
                    )}
                    {['pendiente', 'confirmado'].includes(p.estado) && (
                      <button type="button" className="boton-peligro boton-pequeno" onClick={() => cambiarEstado(p, 'cancelado')}>Cancelar</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </EstadoCarga>
    </section>
  );
}

// <PanelTransportes>: el transportista ve cargas sin asignar en su ruta y avanza las que tomó.
const SIGUIENTE = { sin_asignar: ['asignado', 'Tomar carga'], asignado: ['en_ruta', 'Salir a ruta'], en_ruta: ['entregado', 'Marcar entregado'] };

export function PanelTransportes({ token, usuario, onAviso }) {
  const { datos, cargando, error, cargar } = useDatosProtegidos('/transportes', token);
  const [vista, setVista] = useState('disponibles');

  async function avanzar(t) {
    const [estado] = SIGUIENTE[t.estado];
    try {
      await llamarApi(`/transportes/${t.id}`, { metodo: 'PATCH', cuerpo: { estado }, token });
      onAviso({ tipo: 'exito', texto: `Transporte #${t.id} actualizado.` });
      cargar();
    } catch (err) {
      onAviso({ tipo: 'error', texto: err.message });
    }
  }

  const visibles = datos.filter((t) => (vista === 'disponibles' ? t.estado === 'sin_asignar' : t.transportista?.id === usuario.id));
  const puedeAvanzar = usuario.rol === 'transportista' || usuario.rol === 'admin';

  return (
    <section className="contenedor seccion" aria-labelledby="titulo-transporte">
      <h2 id="titulo-transporte">Operaciones de transporte</h2>
      <div className="pestanas" role="group" aria-label="Filtrar transportes">
        <button type="button" aria-pressed={vista === 'disponibles'} onClick={() => setVista('disponibles')}>Cargas disponibles</button>
        <button type="button" aria-pressed={vista === 'mias'} onClick={() => setVista('mias')}>Mis viajes</button>
      </div>
      <EstadoCarga cargando={cargando} error={error} onReintentar={cargar} vacio={!visibles.length} mensajeVacio={vista === 'disponibles' ? 'No hay cargas pendientes ahora mismo.' : 'Aún no has tomado ninguna carga.'}>
        <div className="rejilla-tarjetas">
          {visibles.map((t) => (
            <article key={t.id} className="tarjeta" aria-labelledby={`t-${t.id}`}>
              <div className="tarjeta-cabeza"><h3 id={`t-${t.id}`}>🚚 {t.carga}</h3><Insignia estado={t.estado} /></div>
              <p><strong>Ruta:</strong> {t.origen} → {t.destino}</p>
              <p><strong>Salida:</strong> {fecha(t.fechaSalida)}</p>
              {t.transportista && <p><strong>Transportista:</strong> {t.transportista.nombre}</p>}
              {puedeAvanzar && SIGUIENTE[t.estado] && (
                <button type="button" className="boton-principal" onClick={() => avanzar(t)}>{SIGUIENTE[t.estado][1]}</button>
              )}
            </article>
          ))}
        </div>
      </EstadoCarga>
    </section>
  );
}

// <PanelHistorial>: la administración revisa la auditoría de todos los cambios.
export function PanelHistorial({ token }) {
  const { datos, cargando, error, cargar } = useDatosProtegidos('/historial', token);
  return (
    <section className="contenedor seccion" aria-labelledby="titulo-historial">
      <h2 id="titulo-historial">Historial de movimientos</h2>
      <EstadoCarga cargando={cargando} error={error} onReintentar={cargar} vacio={!datos.length}>
        <ol className="historial">
          {datos.slice(0, 40).map((h) => (
            <li key={h.id}><time dateTime={h.fecha}>{new Date(h.fecha).toLocaleString('es-DO')}</time> — {h.usuario} marcó {h.entidad} #{h.entidadId} como <strong>{h.accion}</strong></li>
          ))}
        </ol>
      </EstadoCarga>
    </section>
  );
}
