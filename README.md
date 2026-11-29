# AgroValle — Del campo al mercado

Proyecto Final de **Programación III (INF-516 / INF5160-18)**, UASD. Profesor: Dr. Edian F. Franco.
**Grupo 9 · Caso 7: MercadoFrontera (Región El Valle: San Juan y Elías Piña)**

| Integrante | Matrícula |
|---|---|
| Javier De Jesús Lora Brea | DF-3328 |
| Hugo Sdarllin García Pérez | 100492061|

## Recorrido del proyecto (entregas del semestre)

Este repositorio reúne todo el trabajo de AgroValle desde el primer hito. Así se puede ver cómo el proyecto creció de una página HTML a una aplicación completa con React, API y datos.

| # | Entrega | Archivo |
|---|---|---|
| 1 | Hito 0: Comprender antes de programar | [docs/entregas-anteriores/01_Hito0_Comprender_antes_de_programar.pdf](docs/entregas-anteriores/01_Hito0_Comprender_antes_de_programar.pdf) |
| 2 | Actividad en Grupo 01: Artículos de la realidad de la programación web | [docs/entregas-anteriores/02_Actividad_Grupo01_Articulos_programacion_web.pdf](docs/entregas-anteriores/02_Actividad_Grupo01_Articulos_programacion_web.pdf) |
| 3 | Asignación: Identidad visual del proyecto | [docs/entregas-anteriores/03_Asignacion_Identidad_visual_del_proyecto.pdf](docs/entregas-anteriores/03_Asignacion_Identidad_visual_del_proyecto.pdf) |
| 4 | Hito 2: Primera identidad visual (PDF y página web) | [docs/entregas-anteriores/04_Hito2_Primera_identidad_visual.pdf](docs/entregas-anteriores/04_Hito2_Primera_identidad_visual.pdf) · [docs/entregas-anteriores/04_Hito2_pagina_web/](docs/entregas-anteriores/04_Hito2_pagina_web/) |
| 5 | Hitos del proyecto final: API REST y migración a React | Carpetas [backend/](backend/) y [frontend/](frontend/) |
| 6 | Proyecto Final: documento y presentación | [docs/05_Proyecto_Final_AgroValle.pdf](docs/05_Proyecto_Final_AgroValle.pdf) · [docs/06_Presentacion_AgroValle.pptx](docs/06_Presentacion_AgroValle.pptx) |

## ¿Qué problema resolvemos?

En San Juan y Elías Piña, productores, compradores y transportistas se coordinan por llamadas y WhatsApp. Esa información llega tarde o no llega. La cosecha pierde valor mientras espera comprador, los colmados y supermercados no saben qué hay disponible y los camiones regresan vacíos.

**AgroValle** centraliza la oferta y la demanda agrícola de la región en una sola aplicación web:

- **Productores:** publican su cosecha disponible, con cantidad, precio, fecha límite y **foto**.
- **Compradores:** buscan y filtran ofertas (por rubro, provincia, precio, cantidad y cercanía) y hacen pedidos.
- **Transportistas:** ven las cargas de los pedidos confirmados y las toman, para no viajar vacíos.
- **Centros de acopio:** cada uno muestra su ubicación y espacio libre, para consolidar la carga.
- **Administración:** consulta el historial (auditoría) de todos los movimientos.

## Arquitectura

```
Usuario → React (Vite) → fetch() → API REST (Node.js + Express) → persistencia JSON → respuesta JSON → React actualiza la interfaz
                         ↘ Open-Meteo (pronóstico de lluvia, datos abiertos)
                         ↘ Geolocalización del navegador → la API ordena por distancia (Haversine)
```

```
AgroValle/
├── backend/                 API REST (Node.js + Express)
│   ├── src/
│   │   ├── app.js           Configuro Express, rutas, 404 y errores
│   │   ├── server.js        Arranco el servidor
│   │   ├── db.js            Persistencia en data/agrovalle.json
│   │   ├── seed.js          Datos iniciales de la región
│   │   ├── reiniciar.js     npm run seed
│   │   ├── validaciones.js  Validación de datos y cálculo de distancias
│   │   ├── middleware/auth.js  Claves con scrypt, token firmado (HMAC) y control por rol
│   │   └── rutas/           general.js, ofertas.js, pedidos.js (pedidos + transportes)
│   ├── data/agrovalle.json  Base de datos
│   ├── uploads/ofertas/     Fotos que suben los productores
│   └── test/api.test.js     13 pruebas automáticas de todos los endpoints
├── docs/                    Documento final, presentación y entregas anteriores del semestre
└── frontend/                Interfaz en React + Vite
    ├── public/imagenes/     Logos e imágenes de la identidad visual (Hito 2)
    └── src/
        ├── App.jsx          Estado principal y flujo de la aplicación
        ├── api.js           Todas las llamadas fetch() a la API
        ├── estilos.css      Identidad visual, responsive y accesibilidad
        └── componentes/     Encabezado, TarjetaOferta, FiltrosOfertas, FormularioOferta,
                             FormularioPedido, Acceso, PanelClima, CentrosCercanos, MapaOfertas,
                             Paneles (pedidos, transportes, historial), Comunes (EstadoCarga,
                             Insignia, Aviso, Campo)
```

## Cómo instalar y ejecutar

Requisito: **Node.js 18 o superior**.

```bash
# 1. Instalo las dependencias de backend y frontend
npm run instalar

# 2. Arranco la API (puerto 3000)
cd backend
npm start

# 3. En otra terminal, arranco React (puerto 5173)
cd frontend
npm run dev
```

Después abro **http://localhost:5173**. En desarrollo, Vite redirige `/api` al puerto 3000.

**Modo producción (un solo servidor):**

```bash
npm run build   # instalo todo y compilo React a frontend/dist
npm start       # Express sirve la API en /api y la app React en /
```

Abro **http://localhost:3000**.

**Otros comandos:**

```bash
npm test                 # ejecuto las 13 pruebas automáticas de la API
cd backend && npm run seed   # vuelvo a los datos de ejemplo antes de una demostración
```

### Cuentas de demostración

| Rol | Correo | Clave |
|---|---|---|
| Productor | productor@agrovalle.do | Agro2026! |
| Productora | rosa@agrovalle.do | Agro2026! |
| Comprador | comprador@agrovalle.do | Compra2026! |
| Transportista | transportista@agrovalle.do | Ruta2026! |
| Administración | admin@agrovalle.do | Admin2026! |
| Administración (Prof. Edian Franklin Franco De los Santos) | edian.franco@agrovalle.do | ProfesorINF516! |
| Administración (Hugo) | hugo@agrovalle.do | HugoGrupo9! |
| Administración (Javier) | jlora@agrovalle.do | JavierGrupo9! |

Estas cuentas también aparecen como botones en la pantalla de inicio de sesión.

## Despliegue

El proyecto está preparado para desplegarse como **un solo servicio web** en Render, Railway o Azure App Service:

- **Build command:** `npm run build`
- **Start command:** `npm start`
- **Variables de entorno:** `JWT_SECRET` (un texto largo y secreto). El puerto `PORT` lo asigna el hosting.

Los pasos detallados para GitHub, las etiquetas por hito y Render están en **COMO-SUBIR.md**.

Enlace de la aplicación desplegada: **https://agrovalle.onrender.com** (plan gratis de Render: si estuvo inactiva, la primera carga tarda unos 50 segundos)
Repositorio: https://github.com/jlora01/agrovalle

## Datos y persistencia

Los datos se guardan en `backend/data/agrovalle.json`, así que sobreviven cuando reinicio el servidor. La escritura es atómica: primero escribo un archivo temporal y luego lo renombro. Hay **7 entidades relacionadas**:

| Entidad | Campos principales | Relaciones |
|---|---|---|
| usuarios | nombre, correo, rol, teléfono, municipio, clave (hash) | rol: productor, comprador, transportista o admin |
| rubros | nombre, unidad | — |
| centros | nombre, municipio, provincia, lat, lng, capacidad, ocupado | — |
| ofertas | cantidad, precioUnidad, disponibleHasta, provincia, municipio, lat, lng, estado | productorId → usuarios, rubroId → rubros, centroId → centros |
| pedidos | cantidad, total, destino, estado | ofertaId → ofertas, compradorId → usuarios |
| transportes | origen, destino, fechaSalida, estado | pedidoId → pedidos, transportistaId → usuarios |
| historial | entidad, entidadId, acción, fecha | usuarioId → usuarios |

## Documentación de la API REST

**URL base:** `/api`. Todas las respuestas son JSON.
Las rutas marcadas con 🔒 requieren el encabezado `Authorization: Bearer <token>`, que se obtiene en el login.

| # | Método | Endpoint | Acceso | Descripción | Códigos |
|---|---|---|---|---|---|
| 1 | POST | `/api/auth/login` | Público | Inicia sesión y devuelve el token | 200, 400, 401 |
| 2 | GET | `/api/auth/perfil` | 🔒 Cualquiera | Datos del usuario de la sesión | 200, 401 |
| 3 | GET | `/api/rubros` | Público | Catálogo de rubros | 200 |
| 4 | GET | `/api/centros?lat=&lng=` | Público | Centros de acopio; con coordenadas, ordenados por distancia | 200, 400 |
| 5 | GET | `/api/ofertas` | Público | Lista con filtros: `rubro`, `provincia`, `estado`, `precioMax`, `cantidadMin`, `lat`, `lng`, `radioKm`, `orden` | 200, 400 |
| 6 | GET | `/api/ofertas/:id` | Público | Detalle de una oferta | 200, 404 |
| 7 | POST | `/api/ofertas` | 🔒 Productor | Publica una cosecha (con foto opcional en `imagen`) | 201, 400, 401, 403 |
| 8 | PATCH | `/api/ofertas/:id` | 🔒 Dueño | Modifica precio, cantidad, fecha, estado o foto (`imagen: null` la quita) | 200, 400, 403, 404 |
| 9 | DELETE | `/api/ofertas/:id` | 🔒 Dueño | Elimina la oferta (si no tiene pedidos activos) | 204, 403, 404, 409 |
| 10 | GET | `/api/pedidos?estado=` | 🔒 Comprador/Productor | Pedidos propios (comprador) o recibidos (productor) | 200, 401, 403 |
| 11 | POST | `/api/pedidos` | 🔒 Comprador | Hace un pedido y descuenta el inventario | 201, 400, 404, 409 |
| 12 | PATCH | `/api/pedidos/:id` | 🔒 Productor / Comprador | Confirma, cancela o entrega; al confirmar, crea el transporte | 200, 400, 403, 404 |
| 13 | GET | `/api/transportes?estado=&mios=` | 🔒 Cualquiera | Operaciones de transporte | 200, 401 |
| 14 | PATCH | `/api/transportes/:id` | 🔒 Transportista | Toma la carga → en ruta → entregado | 200, 400, 403, 404 |
| 15 | GET | `/api/historial?entidad=` | 🔒 Admin | Auditoría de todos los cambios | 200, 401, 403 |

Además, `GET /api` devuelve la lista de endpoints, y cualquier ruta inexistente responde **404** en JSON.

### Ejemplos

**Iniciar sesión**

```http
POST /api/auth/login
Content-Type: application/json

{ "correo": "productor@agrovalle.do", "clave": "Agro2026!" }
```

```json
200 OK
{ "token": "eyJpZCI6Mi...", "usuario": { "id": 2, "nombre": "Julián Encarnación", "rol": "productor", ... } }
```

**Publicar una cosecha**

```http
POST /api/ofertas
Authorization: Bearer eyJpZCI6Mi...
Content-Type: application/json

{ "rubroId": 2, "centroId": 1, "cantidad": 100, "precioUnidad": 1750,
  "disponibleHasta": "2026-12-20", "provincia": "San Juan",
  "municipio": "San Juan de la Maguana", "descripcion": "Maíz amarillo" }
```

```json
201 Created
{ "id": 9, "rubro": "Maíz", "unidad": "quintal", "estado": "disponible", "productor": { "nombre": "Julián Encarnación" }, ... }
```

**Datos inválidos**

```json
400 Bad Request
{ "error": "Los datos de la oferta no son válidos.",
  "detalles": [
    { "campo": "precioUnidad", "mensaje": "El precio debe ser un número mayor que 0." },
    { "campo": "provincia", "mensaje": "La provincia debe ser una de: San Juan, Elías Piña." } ] }
```

**Hacer un pedido**

```http
POST /api/pedidos
Authorization: Bearer <token del comprador>

{ "ofertaId": 1, "cantidad": 20, "destino": "Santo Domingo Este" }
```

```text
201 Created  → la oferta baja de 120 a 100 quintales
409 Conflict → si se pide más de lo disponible
```

### Foto de la oferta

El productor elige una foto en el formulario. Antes de enviarla, el navegador la reduce a un máximo de 900 px en JPEG (una foto de celular de 4 MB baja a unos 150 KB), así se sube rápido aunque la señal del campo sea mala. La envío en el campo `imagen` como *data URL* en base64. La API acepta solo JPG, PNG o WebP de máximo 600 KB, guarda el archivo en `backend/uploads/ofertas/` y devuelve `imagenUrl` (por ejemplo `/uploads/ofertas/oferta-9-1764380000000.jpg`). Si la oferta no tiene foto, la tarjeta muestra un ícono del rubro.

### Reglas de negocio que implementamos

- Un pedido descuenta la cantidad de la oferta de inmediato, para que dos compradores no reserven la misma mercancía. Si se cancela, la cantidad vuelve a la oferta.
- Los pedidos siguen estados válidos: `pendiente → confirmado → entregado`, o `cancelado`. Un cambio inválido responde 400.
- Al **confirmar** un pedido, la API crea automáticamente una operación de transporte `sin_asignar`.
- Cuando el transportista marca la carga como **entregada**, el pedido también queda entregado.
- No se puede eliminar una oferta con pedidos activos (409). Solo el dueño de la oferta puede editarla o borrarla (403).
- Cada cambio queda registrado en el **historial**.

## Integraciones (criterio 9)

- **Mapa interactivo (Leaflet + OpenStreetMap):** muestra las ofertas, los centros de acopio y la ubicación del usuario. Al tocar un marcador aparece el detalle.
- **Geolocalización:** con `navigator.geolocation`, el usuario comparte su ubicación y la API calcula la distancia a cada oferta y centro de acopio con la fórmula de Haversine. Así el comprador ve primero lo más cercano y puede filtrar por radio (10, 25 o 50 km). Esto reduce el costo del flete, que es parte del problema del caso.
- **API externa de datos abiertos:** [Open-Meteo](https://open-meteo.com/) da el pronóstico de lluvia de los próximos días para San Juan de la Maguana y Comendador. La lluvia decide cuándo conviene cosechar, secar la habichuela y sacar camiones por caminos de tierra, así que la app la traduce en un consejo práctico.

## Accesibilidad y usabilidad

- HTML semántico (`header`, `nav`, `main`, `section`, `article`, `footer`, `table` con `caption` y `th scope`).
- Enlace "Saltar al contenido" y foco visible en todos los controles.
- Formularios con `label` asociado, `aria-invalid` y mensajes de error enlazados con `aria-describedby`. El foco va al primer campo con error.
- Mensajes de estado con `aria-live` (carga, éxito, error). Los estados usan texto además del color.
- Colores de la identidad visual con contraste AA. El ámbar no se usa como color de texto sobre blanco.
- Diseño responsive: menú desplegable en móviles y tablas que se convierten en tarjetas en pantallas pequeñas.
- Áreas táctiles de 44 px y respeto a `prefers-reduced-motion`.

## Pruebas

`npm test` ejecuta 13 pruebas automáticas (`node:test`) que cubren los 15 endpoints y la subida de fotos. Comprueban los casos correctos y los errores 400, 401, 403, 404 y 409, además del ciclo completo: publicar → pedir → confirmar → transportar → entregar. Uso un archivo de datos temporal para no tocar los datos reales.

## Qué aprendimos

- Pasar de páginas HTML/CSS/JS tradicionales a una arquitectura de **componentes con estado** en React: props, `useState`, `useEffect` y un hook propio (`useDatosProtegidos`).
- Diseñar una API REST pensando en **recursos**, en los métodos HTTP correctos y en códigos de estado que expliquen lo que pasó.
- Que una aplicación que "funciona" no es suficiente: también tiene que validar, manejar errores, controlar quién puede hacer qué y ser accesible para todos.

## Tecnologías

React 19, Vite 6, Leaflet + OpenStreetMap, Node.js, Express 4, CORS, `node:crypto` (scrypt + HMAC), `node:test`, Open-Meteo y la Geolocation API.
