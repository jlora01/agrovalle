// Este es el punto de entrada: arranco el servidor en el puerto indicado.
import app from './app.js';

// Uso el puerto que me dé el hosting (Render, Railway...) o el 3000 en mi computadora.
const PUERTO = process.env.PORT || 3000;

app.listen(PUERTO, () => {
  console.log(`API AgroValle funcionando en http://localhost:${PUERTO}/api`);
});
