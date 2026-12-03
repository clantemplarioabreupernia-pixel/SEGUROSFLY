# WHITEPAPER TÉCNICO DE ARQUITECTURA Y PRODUCTO
## **SEGUROSFLY TV (v2.0 Enterprise Multi-Dispositivo)** — Estación FAST TV 100% Autónoma, PWA Instalable y Servidor Broadcast Seguro

**Destinatario:** Fly Group Corp / SegurosFly (`https://segurosfly.com`)  
**Compatibilidad:** PC (Windows / macOS / Linux) • Laptop • Tablet • Celular (iOS / Android)  
**Stack Tecnológico:** React 19 • TypeScript • Vite 8 • PWA (`vite-plugin-pwa`) • HTML5 Canvas 2D (60 FPS Full HD) • WebAudio API • WebRTC (PeerJS) • IndexedDB • Node.js / Express Autocontenido • Docker + Caddy HTTPS  

---

### 1. Resumen Ejecutivo y Capacidades Comerciales
**SegurosFly TV** es una estación de televisión corporativa digital (**FAST TV**) y sala de control maestro (**Master Control Room — MCR**) lista para comercialización empresarial. Funciona de forma autónoma sin llaves de API de pago ni suscripciones externas:

1. **Multi-Dispositivo e Instalable (PWA):** Adaptada automáticamente para **PC, Laptop, Tablet y Celular**, con botón nativo **"Instalar App"** en escritorio, Android y guía iOS Safari para ejecutarla como aplicación independiente. En tablets y teléfonos, los monitores **PGM (Rojo)** y **PVW (Verde)** aparecen primero arriba para control táctil inmediato.
2. **Seguridad Master + Tokens de Corresponsal:** Consola Master protegida con contraseña (`scrypt` + tokens HMAC-SHA256 en memoria). En primer arranque solicita crear la clave Master (o usa `MASTER_ACCESS_PASSCODE` desde entorno), y cada código QR de corresponsal (`?mode=reporter`) lleva su token firmado temporal sin exponer credenciales.
3. **Logs Persistentes en Disco:** Registro continuo con rotación automática (2 MB) en `logs/segurosfly-tv.log` visible directamente desde el botón **Logs** de la consola Master.
4. **Servidor Autocontenido (Sin `node_modules` en Producción):** `dist/server.cjs` empaqueta Express internamente; basta Node.js + `dist/` + `public/` + el script de arranque (`INICIAR_SEGUROSFLY_TV.bat` en Windows o `INICIAR_SEGUROSFLY_TV.sh` en macOS/Linux).
5. **Despliegue Empresarial HTTPS:** Incluye `Dockerfile`, `docker-compose.yml` con volúmenes persistentes (`data/`, `logs/`) y `Caddyfile` para TLS/HTTPS automático con Let's Encrypt.

---

### 2. Modos de Operación
* **Consola Master (`/`):** Requiere autenticación de operador. Incluye monitores duales **PGM (Rojo)** y **PVW (Verde)**, conmutación **CUT / T-Bar**, vitrina comercial de asistencia al viajero (`+190 países`, WhatsApp `+1 936 548 6775`), generador de caracteres, consola de audio, parrilla 24/7 y enlace móvil WebRTC.
* **Salida Limpia 16:9 (`?mode=broadcast`) & Overlay (`?mode=overlay`):** Señal limpia a pantalla completa `1080p` con grabación `.webm` y controles de audio desacoplados sin parpadeos.
* **Corresponsal Móvil (`?mode=reporter`):** Se abre escaneando el QR desde cualquier teléfono o tablet para enviar cámara/micrófono en vivo hacia **CAM 2** con retorno de estudio.
* **Visor Público (`?mode=viewer`):** Pantalla pública en tiempo real de lo que ve la audiencia al aire con botón directo de cotización por WhatsApp e instalación PWA.

---

### 3. Guía Rápida de Arranque y Distribución
1. **Generar paquete comercial listo para comprimir en `.zip`:**
   ```bash
   npm run package:release
   ```
   Esto crea `release/SEGUROSFLY-TV-PRODUCCION/` con `dist/`, `public/`, `.env.example`, `INICIAR_SEGUROSFLY_TV.bat`, `INICIAR_SEGUROSFLY_TV.sh`, `Dockerfile`, `docker-compose.yml` y `Caddyfile`.
2. **Arranque local en Windows:** Doble clic en `INICIAR_SEGUROSFLY_TV.bat` (requiere Node.js 18/20+).
3. **Arranque local en macOS / Linux:** Ejecutar `./INICIAR_SEGUROSFLY_TV.sh`.
4. **Producción en Internet con HTTPS (Caddy + Docker):**
   ```bash
   DOMAIN=tv.tudominio.com MASTER_ACCESS_PASSCODE=TuClaveSegura docker compose --profile https up -d --build
   ```
   *(El protocolo HTTPS es necesario fuera de `localhost` para habilitar cámara/micrófono WebRTC e instalación PWA en dispositivos remotos.)*
