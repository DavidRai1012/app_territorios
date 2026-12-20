import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Configuración de Vite para el cliente de App Web Flores.
// El proxy redirige las llamadas /api y el socket al servidor local (puerto 3000)
// durante el desarrollo, para que el cliente (puerto 5173) hable con el backend
// sin problemas de CORS.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true, // escuchar en todas las interfaces de red (acceso desde el móvil)
    proxy: {
      '/api': 'http://localhost:3000',
      '/socket.io': {
        target: 'http://localhost:3000',
        ws: true
      }
    }
  }
});
