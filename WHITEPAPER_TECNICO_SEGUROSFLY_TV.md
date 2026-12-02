# WHITEPAPER TÉCNICO DE ARQUITECTURA Y PRODUCTO
## **SEGUROSFLY TV (v1.0 Enterprise)** — Estación FAST TV 100% Autónoma, Mezclador Web MCR y Retransmisión WebRTC sin Costos de API

**Destinatario:** Fly Group Corp / SegurosFly (`https://segurosfly.com`)  
**Modelo Operativo:** 100% Autónomo y Determinista · Cero API Keys · Cero Suscripciones Mensuales Externas  
**Stack Tecnológico:** React 19 • TypeScript • Vite 8 • HTML5 Canvas 2D (60 FPS Full HD) • WebAudio API • WebRTC (PeerJS) • IndexedDB • Node.js / Express • Docker  

---

### 1. Propuesta de Valor y Resumen Ejecutivo
**SegurosFly TV** es una estación de televisión corporativa digital (**FAST TV**) y sala de control maestro (**Master Control Room — MCR**) que corre directamente en la web sin depender de software externo ni costos recurrentes de inteligencia artificial o servidores de transcodificación RTMP.

Su arquitectura desplaza el compositor de video 1080p, la carátula institucional, los zócalos comerciales, el ticker en vivo, los códigos QR dinámicos de conversión a WhatsApp (`+1 936 548 6775`) y el enlace bidireccional de celulares directamente al navegador, respaldado por un servidor ligero Node.js/Express listo para Docker o despliegue en la nube.

---

### 2. Ciclo Completo de Operación y Presentación en Vivo
1. **Encendido con Carátula Oficial SegurosFly (`PGM`) + Previa Continua (`PVW`):**
   * Al abrir la consola, el monitor **Master (`PGM`)** inicia protegido con la **Carátula Oficial de Estudio SegurosFly** (estética de lámpara LED dorada, fondo azul marino `#123550`, métricas corporativas y respaldo Koris General Insurance & Lloyd's of London). Esta carátula también puede activarse manualmente en cualquier momento durante actualizaciones o pausas técnicas.
   * Al mismo tiempo, la **Previa Verde (`PVW`)** arranca reproduciendo en bucle continuo la parrilla base de **5 cápsulas de viajes (`/media-segurosfly/viaje-1.mp4` a `viaje-5.mp4`)** o los videos `.mp4` que el operador cargue en la bóveda local IndexedDB.
2. **Paso a Emisión (`AL AIRE` / `CUT`):**
   * Con un solo clic en **SACAR AL AIRE** (o barra espaciadora), el Master levanta la carátula de inicio y transmite en vivo la programación preparada en `PVW` con zócalos de planes (**Plan Smart USD 60K**, **Plan Plus Schengen USD 100K**, **Plan Max USD 200K**, **eSIM & Salas VIP**).
3. **Visor Público en Teléfono (`?mode=viewer`) — "Lo que ve el mundo":**
   * Al escanear el **QR de Visor Público** desde la consola Master, cualquier teléfono o pantalla remota recibe por **WebRTC** en tiempo real exactamente la señal final compuesta del `PGM` (carátula, videos, cámaras, zócalos y botón directo a WhatsApp), permitiendo validar y demostrar en vivo lo que ve la audiencia.
4. **Corresponsal Móvil (`CAM 2` — `?mode=reporter`) y Estudio (`CAM 1`):**
   * Escaneando el QR de corresponsal, un teléfono transmite cámara y micrófono en vivo hacia `CAM 2` con retorno de estudio y tally rojo/verde, permitiendo alternar con `CAM 1` en pantalla completa, dividida (50/50) o recuadro (PIP).

---

### 3. Arquitectura Técnica por Capas

#### 3.1 Backend & Señalización (`server.ts` — Puerto `3000`)
Servidor Express compilado a producción (`dist/server.cjs`):
* `GET /api/health`: Estado del servidor autónomo (`autonomous: true`).
* `POST /api/webrtc/register`, `POST /api/webrtc/reporter-heartbeat`, `GET /api/webrtc/room/:roomId`, `POST /api/webrtc/relay`: Coordinación y descubrimiento de salas WebRTC (`segurosfly-tv-live`) para corresponsales móviles y visores públicos.
* `POST /api/agent/FLY-BOT`, `POST /api/agent/architect`, `POST /api/agent/l2`: Control determinista local, secuenciador automático de parrilla 24/7 y verificación de estado sin llamadas a APIs externas.

#### 3.2 Motor Gráfico & Multimedia (`src/utils/`)
* `canvasRenderer.ts`: Compositor Full HD `1920x1080` a 60 FPS sin dependencias externas (incluye Carátula Oficial de Inicio/Actualización, respaldo documental de la parrilla de 5 viajes, zócalos corporativos, mosca animada y código QR dinámico a `https://wa.me/19365486775`).
* `localVideoDb.ts`: Almacenamiento persistente en **IndexedDB** (`SEGUROSFLYTvLocalVault_v1`) para programar días completos con archivos `.mp4` locales sin consumir ancho de banda de subida.
* `segurosFlyAudioPulse.ts`: Síntesis de audio y cortinillas corporativas mediante **WebAudio API** sin archivos externos.

#### 3.3 Despliegue (`Dockerfile` & `docker-compose.yml`)
* Construcción multi-etapa con `node:20-alpine` (`npm run build` -> `vite build` + `esbuild server.ts`) y arranque en producción mediante `npm start` (`node dist/server.cjs`) en el puerto `3000`.
* Sin variables de entorno secretas ni llaves de API requeridas para operar.

---

### 4. Retransmisión Flexible para Clientes
SegurosFly TV funciona de manera autónoma como canal web embebible (`?mode=broadcast` y `?mode=viewer`), y su salida limpia `16:9` en `1080p` con grabación directa `.webm` permite que cada cliente conecte o retransmita su señal hacia cualquier plataforma o pantalla corporativa que decida utilizar.
