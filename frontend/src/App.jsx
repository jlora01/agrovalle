// <App>: componente principal. Aquí vive el estado compartido (sesión, ofertas, filtros, ubicación)
// y desde aquí paso los datos a los demás componentes por props.
// Flujo completo: Usuario → React → API REST → datos (JSON) → respuesta → actualización de la interfaz.
import { useEffect, useState, useCallback } from 'react';
import Encabezado from './componentes/Encabezado.jsx';
import TarjetaOferta from './componentes/TarjetaOferta.jsx';
import FiltrosOfertas from './componentes/FiltrosOfertas.jsx';
import FormularioOferta from './componentes/FormularioOferta.jsx';
import FormularioPedido from './componentes/FormularioPedido.jsx';
import Acceso from './componentes/Acceso.jsx';
import PanelClima from './componentes/PanelClima.jsx';
import CentrosCercanos from './componentes/CentrosCercanos.jsx';
import MapaOfertas from './componentes/MapaOfertas.jsx';
import { PanelPedidos, PanelTransportes, PanelHistorial } from './componentes/Paneles.jsx';
import { EstadoCarga, Aviso } from './componentes/Comunes.jsx';
import { llamarApi, aQuery } from './api.js';

// Leo y guardo la sesión en localStorage dentro de try/catch, por si el navegador lo bloquea.
const leerSesion = () => { try { return JSON.parse(localStorage.getItem('agrovalle-sesion')) || null; } catch { return null; } };
const guardarSesion = (s) => { try { s ? localStorage.setItem('agrovalle-sesion', JSON.stringify(s)) : localStorage.removeItem('agrovalle-sesion'); } catch { /* sin almacenamiento */ } };

const FILTROS_INICIALES = { rubro: '', provincia: '', precioMax: '', cantidadMin: '', estado: 'disponible', radioKm: '' };

export default function App() {
  const [sesion, setSesion] = useState(leerSesion);
  const [seccion, setSeccion] = useState('inicio');
  const [aviso, setAviso] = useState(null);

  // Estado del listado de ofertas.
  const [ofertas, setOfertas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);

  // Catálogos para los formularios.
  const [rubros, setRubros] = useState([]);
  const [centros, setCentros] = useState([]);

  // Estado de los formularios abiertos.
  const [editando, setEditando] = useState(null); // null = cerrado, {} = nueva, oferta = editar
  const [pidiendo, setPidiendo] = useState(null);

  // Estado de la geolocalización.
  const [ubicacion, setUbicacion] = useState(null);
  const [buscandoUbicacion, setBuscandoUbicacion] = useState(false);
  const [errorUbicacion, setErrorUbicacion] = useState('');

  const usuario = sesion?.usuario;
  const token = sesion?.token;

  // Cargo las ofertas desde la API usando los filtros y, si la tengo, la ubicación del usuario.
  const cargarOfertas = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const parametros = { ...filtros, ...(ubicacion ? { lat: ubicacion.lat, lng: ubicacion.lng } : { radioKm: '' }) };
      const r = await llamarApi('/ofertas' + aQuery(parametros));
      setOfertas(r.datos);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, [filtros, ubicacion]);

  // Cada vez que cambian los filtros espero un momento (300 ms) antes de consultar,
  // para no llamar a la API con cada tecla que se escribe en el precio.
  useEffect(() => {
    const espera = setTimeout(cargarOfertas, 300);
    return () => clearTimeout(espera);
  }, [cargarOfertas]);

  // Cargo los catálogos una sola vez al iniciar.
  useEffect(() => {
    llamarApi('/rubros').then((r) => setRubros(r.datos)).catch(() => {});
    llamarApi('/centros').then((r) => setCentros(r.datos)).catch(() => {});
  }, []);

  // Si el token guardado ya venció, la API responde 401 y cierro la sesión automáticamente.
  useEffect(() => {
    if (!token) return;
    llamarApi('/auth/perfil', { token }).catch((err) => { if (err.status === 401) salir('Tu sesión venció. Vuelve a iniciar sesión.'); });
  }, [token]);

  // Hago que el aviso desaparezca solo después de 5 segundos.
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 5000);
    return () => clearTimeout(t);
  }, [aviso]);

  // Pido la ubicación al navegador (geolocalización). Si el usuario la niega, explico qué pasó.
  function ubicar() {
    if (!('geolocation' in navigator)) return setErrorUbicacion('Tu navegador no permite obtener la ubicación.');
    setBuscandoUbicacion(true);
    setErrorUbicacion('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUbicacion({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setBuscandoUbicacion(false);
        setAviso({ tipo: 'exito', texto: 'Ubicación obtenida: ordené las ofertas y centros por cercanía.' });
      },
      (err) => {
        setBuscandoUbicacion(false);
        setErrorUbicacion(err.code === 1 ? 'No diste permiso de ubicación. Puedes seguir buscando por provincia.' : 'No pude obtener tu ubicación ahora mismo.');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  }

  function entrar(datos) {
    setSesion(datos);
    guardarSesion(datos);
    setAviso({ tipo: 'exito', texto: `¡Bienvenido, ${datos.usuario.nombre}!` });
    setSeccion(datos.usuario.rol === 'transportista' ? 'transporte' : 'ofertas');
  }

  function salir(mensaje) {
    setSesion(null);
    guardarSesion(null);
    setSeccion('inicio');
    setAviso({ tipo: typeof mensaje === 'string' ? 'error' : 'exito', texto: typeof mensaje === 'string' ? mensaje : 'Cerraste sesión correctamente.' });
  }

  // Guardo una oferta: POST si es nueva, PATCH si estoy editando. Luego refresco la lista.
  async function guardarOferta(datos) {
    const esNueva = !editando?.id;
    await llamarApi(esNueva ? '/ofertas' : `/ofertas/${editando.id}`, { metodo: esNueva ? 'POST' : 'PATCH', cuerpo: datos, token });
    setEditando(null);
    setAviso({ tipo: 'exito', texto: esNueva ? 'Tu cosecha ya está publicada para los compradores.' : 'Oferta actualizada.' });
    cargarOfertas();
  }

  async function eliminarOferta(oferta) {
    if (!window.confirm(`¿Seguro que quieres eliminar la oferta de ${oferta.rubro}?`)) return;
    try {
      await llamarApi(`/ofertas/${oferta.id}`, { metodo: 'DELETE', token });
      // Quito la oferta de la lista local para que la pantalla cambie al instante.
      setOfertas((lista) => lista.filter((o) => o.id !== oferta.id));
      setAviso({ tipo: 'exito', texto: 'Oferta eliminada.' });
    } catch (err) {
      setAviso({ tipo: 'error', texto: err.message });
    }
  }

  async function crearPedido(datos) {
    await llamarApi('/pedidos', { metodo: 'POST', cuerpo: datos, token });
    setPidiendo(null);
    setAviso({ tipo: 'exito', texto: 'Pedido enviado. El productor lo verá en su panel para confirmarlo.' });
    cargarOfertas();
  }

  // Decido qué secciones del menú aparecen según el rol.
  const secciones = [
    { id: 'inicio', titulo: 'Inicio' },
    { id: 'ofertas', titulo: 'Ofertas' },
    ...(usuario && ['productor', 'comprador', 'admin'].includes(usuario.rol) ? [{ id: 'pedidos', titulo: 'Pedidos' }] : []),
    ...(usuario ? [{ id: 'transporte', titulo: 'Transporte' }] : []),
    ...(usuario?.rol === 'admin' ? [{ id: 'historial', titulo: 'Historial' }] : [])
  ];

  const esProductor = usuario?.rol === 'productor' || usuario?.rol === 'admin';
  const esComprador = usuario?.rol === 'comprador';

  return (
    <>
      <a href="#contenido" className="saltar">Saltar al contenido principal</a>
      <Encabezado secciones={secciones} seccion={seccion} onCambiar={setSeccion} usuario={usuario} onSalir={() => salir()} />
      <Aviso aviso={aviso} onCerrar={() => setAviso(null)} />

      <main id="contenido" tabIndex="-1">
        {seccion === 'inicio' && (
          <>
            <section className="hero" aria-labelledby="titulo-hero">
              <div className="contenedor hero-interno">
                <div className="hero-texto">
                  <span className="region">Región El Valle (San Juan / Elías Piña)</span>
                  <h1 id="titulo-hero">Conectando la cosecha con el mercado a tiempo</h1>
                  <p>AgroValle centraliza la oferta y la demanda agrícola para que productores, compradores, transportistas y centros de acopio coordinen sin pérdidas ni viajes vacíos.</p>
                  <div className="acciones">
                    <button type="button" className="boton-principal" onClick={() => setSeccion('ofertas')}>Ver ofertas de cosecha</button>
                    {!usuario && <button type="button" className="boton-secundario" onClick={() => setSeccion('acceso')}>Únete a la red</button>}
                  </div>
                </div>
                <img src="/imagenes/campos-cosecha.jpg" alt="Campos agrícolas del valle de San Juan listos para la cosecha" className="hero-imagen" />
              </div>
            </section>
            <div className="contenedor seccion rejilla-inicio">
              <PanelClima />
              <CentrosCercanos ubicacion={ubicacion} onUbicar={ubicar} buscandoUbicacion={buscandoUbicacion} errorUbicacion={errorUbicacion} />
            </div>
          </>
        )}

        {seccion === 'ofertas' && (
          <section className="contenedor seccion" aria-labelledby="titulo-ofertas">
            <div className="titulo-con-accion">
              <h2 id="titulo-ofertas">Ofertas de cosecha</h2>
              {esProductor && !editando && <button type="button" className="boton-principal" onClick={() => setEditando({})}>+ Publicar cosecha</button>}
            </div>
            {!usuario && <p className="estado estado-vacio">Inicia sesión como comprador para hacer pedidos o como productor para publicar tu cosecha.</p>}
            {editando && (
              <FormularioOferta key={editando.id || 'nueva'} rubros={rubros} centros={centros} inicial={editando.id ? editando : null} onGuardar={guardarOferta} onCancelar={() => setEditando(null)} />
            )}
            <FiltrosOfertas
              filtros={filtros} onCambiar={setFiltros} rubros={rubros}
              ubicacion={ubicacion} onUbicar={ubicar} onQuitarUbicacion={() => setUbicacion(null)} buscandoUbicacion={buscandoUbicacion}
            />
            {errorUbicacion && <p className="estado estado-vacio" role="status">{errorUbicacion}</p>}
            {!error && <MapaOfertas ofertas={ofertas} centros={centros} ubicacion={ubicacion} />}
            <p className="resultado" aria-live="polite">{!cargando && !error && `${ofertas.length} oferta(s) encontrada(s)${ubicacion ? ', ordenadas por cercanía' : ''}.`}</p>
            <EstadoCarga cargando={cargando} error={error} onReintentar={cargarOfertas} vacio={!ofertas.length} mensajeVacio="No hay ofertas con esos filtros. Prueba quitando alguno.">
              <div className="rejilla-tarjetas">
                {ofertas.map((o) => {
                  const propia = usuario && (o.productor?.id === usuario.id || usuario.rol === 'admin');
                  return (
                    <TarjetaOferta
                      key={o.id} oferta={o}
                      onPedir={esComprador ? setPidiendo : undefined}
                      onEditar={propia ? setEditando : undefined}
                      onEliminar={propia ? eliminarOferta : undefined}
                    />
                  );
                })}
              </div>
            </EstadoCarga>
          </section>
        )}

        {seccion === 'pedidos' && usuario && <PanelPedidos token={token} usuario={usuario} onAviso={setAviso} />}
        {seccion === 'transporte' && usuario && <PanelTransportes token={token} usuario={usuario} onAviso={setAviso} />}
        {seccion === 'historial' && usuario?.rol === 'admin' && <PanelHistorial token={token} />}
        {seccion === 'acceso' && !usuario && <Acceso onEntrar={entrar} />}
      </main>

      {pidiendo && <FormularioPedido oferta={pidiendo} onConfirmar={crearPedido} onCancelar={() => setPidiendo(null)} />}

      <footer className="pie">
        <div className="contenedor">
          <img src="/imagenes/logo-negativo.png" alt="AgroValle" className="logo-pie" />
          <p>AgroValle — Del campo al mercado. Proyecto Integrador Programación III (INF-516), UASD.</p>
          <p>Grupo 9 · Caso 7: MercadoFrontera (El Valle) · Javier De Jesús Lora Brea y Hugo Sdarllin García Pérez</p>
        </div>
      </footer>
    </>
  );
}
