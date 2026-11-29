// Configuración de Vite. Uso el plugin de React y redirijo /api al backend en el puerto 3000
// para que en desarrollo no tenga problemas de CORS ni tenga que escribir la URL completa.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3000', '/uploads': 'http://localhost:3000' }
  }
});
