# Cómo subo AgroValle a GitHub y a cada tarea del aula virtual

Uso **un solo repositorio** para todo el proyecto, igual que el modelo de la tabla de entregas. El mismo repositorio va creciendo con cada hito y conserva el historial. Para que cada tarea apunte a su versión, marco cada hito con una **etiqueta (tag)**.

## 1. Creo el repositorio (una sola vez)

1. En GitHub creo un repositorio vacío llamado `agrovalle`, sin README, porque ya lo tengo.
2. En la carpeta `AgroValle-ProyectoFinal` abro una terminal y ejecuto:

```bash
git init
git add .
git commit -m "AgroValle: API REST, frontend React e integraciones"
git branch -M main
git remote add origin https://github.com/jlora01/agrovalle.git
git push -u origin main
```

## 2. Marco cada hito con su etiqueta

```bash
git tag -a hito-api-rest -m "Hito: Diseño e implementación de la API REST (Node.js + Express)"
git tag -a hito-react -m "Hito: Migración del frontend a React (Vite)"
git tag -a proyecto-final -m "Proyecto Final AgroValle"
git push origin --tags
```

Cada etiqueta queda con su propio enlace, por ejemplo:
`https://github.com/jlora01/agrovalle/tree/hito-api-rest`

## 3. Qué subo en cada tarea de la UASD Virtual

| Tarea | Qué adjunto | Enlace que pego |
|---|---|---|
| Hito — Diseño e implementación de la API REST | `Grupo9_AgroValle_API_REST.zip` (carpeta `backend/`) y el PDF del proyecto (incluye la tabla de endpoints y las evidencias) | `.../tree/hito-api-rest/backend` |
| Hito — Migración del frontend a React | `Grupo9_AgroValle_React.zip` (carpeta `frontend/`) y el PDF | `.../tree/hito-react/frontend` |
| Proyecto Final | `Grupo9_AgroValle_ProyectoFinal.zip` (todo), el PDF y la presentación PPTX | El repositorio y el enlace de la app desplegada |

> En los ZIP no incluyo `node_modules`, porque se recrean con `npm run instalar`.

## 4. Despliego la aplicación (Render, gratis)

1. Entro a https://render.com con mi cuenta de GitHub, voy a **New → Web Service** y elijo el repositorio `agrovalle`.
2. Configuro:
   - **Build Command:** `npm run build`
   - **Start Command:** `npm start`
   - **Environment Variable:** `JWT_SECRET` = un texto largo inventado.
3. Al terminar, Render me da un enlace como `https://agrovalle.onrender.com`. Ese enlace lo pongo en el README y en la entrega.

> En el plan gratis de Render, el disco se reinicia cada vez que el servicio se vuelve a desplegar, así que los datos y las fotos vuelven a los de ejemplo. Para la demostración eso no es problema.
