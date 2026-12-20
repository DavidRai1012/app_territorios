# Guía rápida: demo de mañana (túnel)

Todo el código está listo y commiteado. Para mostrar la app desde cualquier
dispositivo por Internet, hay que levantar 2 cosas en tu PC y abrir un túnel.

## 1. Compilar el cliente (una vez, si cambió algo)

```powershell
cd app_web_flores\cliente
npm.cmd run build
```

Esto genera `cliente/dist`, que el servidor sirve. **Importante:** el servidor
sirve la app compilada + la API + Socket.IO todo junto en el puerto 3000, así que
el túnel solo necesita exponer el 3000 (no hace falta Vite para la demo).

## 2. Levantar el servidor

```powershell
cd app_web_flores\servidor
node server.cjs
```

Debe decir: `Servidor App Web Flores escuchando en el puerto 3000`.
Verifica en tu PC: http://localhost:3000 (debe cargar la app completa).

## 3. Abrir el túnel (en OTRO terminal)

Opción A — localtunnel (sin instalar nada, sin cuenta):
```powershell
npx localtunnel --port 3000
```
Imprime una URL tipo `https://xxxx.loca.lt`. Esa es la que compartes.

- La primera vez que alguien entra, localtunnel muestra una página de aviso que
  pide una "contraseña": es tu **IP pública** (la ves en https://whatismyipaddress.com).
  Se escribe una vez y entra.

Opción B — cloudflared (más estable para tiempo real; requiere instalarlo):
```powershell
winget install --id Cloudflare.cloudflared
cloudflared tunnel --url http://localhost:3000
```
Imprime una URL `https://xxxx.trycloudflare.com`. No pide contraseña. Mejor para
Socket.IO.

> Recomendación: si localtunnel se queda colgado o da 503, usa cloudflared
> (opción B). Es más fiable para WebSocket (Socket.IO).

## 4. Probar la sincronización en vivo

- Abre la URL del túnel en 2 dispositivos (tu PC y el móvil, o dos móviles).
- En uno, marca una cara o "Completar manzana".
- En el otro, el cambio aparece **solo** (sin recargar): eso es Socket.IO.

## Qué funciona en esta demo

- Ver los 37 territorios, "mostrar solo este" / "mostrar todos".
- Abrir una manzana, ver sus caras numeradas, marcarlas (gris→verde), completar.
- Estados gris/amarillo/verde de manzana y territorio.
- Sincronización en tiempo real entre dispositivos.
- Satélite y 3D.

## Qué NO está (por límite de créditos; pendientes)

- Negocios (caras de negocio + maletines) — Fase E.
- Acceso con contraseña general + PIN — Fase F (ahora cualquiera que tenga la URL
  puede editar; es una demo).
- Cola offline / reconexión robusta.
- Giroscopio / ubicación.
- Empaquetado Android, despliegue Oracle.
- Ajuste de geometría de territorios/manzanas (hito H1).
