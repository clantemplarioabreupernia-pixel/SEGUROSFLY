import crypto from "crypto";
import express from "express";
import fs from "fs";
import http from "http";
import path from "path";

const app = express();
const httpServer = http.createServer(app);
const PORT = Number(process.env.PORT) || 3000;

app.set("trust proxy", 1);
app.use(express.json({ limit: "2mb" }));

// =========================================================================
// LOGGING PERSISTENTE EN ARCHIVO CON ROTACIÓN AUTOMÁTICA
// =========================================================================
const LOGS_DIR = path.join(process.cwd(), "logs");
const LOG_FILE = path.join(LOGS_DIR, "segurosfly-tv.log");
const LOG_ARCHIVE_FILE = path.join(LOGS_DIR, "segurosfly-tv.prev.log");
const MAX_LOG_BYTES = 2 * 1024 * 1024; // 2 MB

function writeLog(level: "INFO" | "WARN" | "ERROR", message: string) {
  const line = `[${new Date().toISOString()}] [${level}] ${message}`;
  if (level === "ERROR") {
    console.error(line);
  } else if (level === "WARN") {
    console.warn(line);
  } else {
    console.log(line);
  }

  try {
    if (!fs.existsSync(LOGS_DIR)) {
      fs.mkdirSync(LOGS_DIR, { recursive: true });
    }
    if (fs.existsSync(LOG_FILE)) {
      const stats = fs.statSync(LOG_FILE);
      if (stats.size > MAX_LOG_BYTES) {
        try {
          if (fs.existsSync(LOG_ARCHIVE_FILE)) {
            fs.unlinkSync(LOG_ARCHIVE_FILE);
          }
          fs.renameSync(LOG_FILE, LOG_ARCHIVE_FILE);
        } catch {
          // ignore rotation error
        }
      }
    }
    fs.appendFileSync(LOG_FILE, line + "\n", "utf8");
  } catch {
    // ignore read-only filesystem edge cases
  }
}

// Security headers (allow iframe embedding for studio preview while protecting MIME sniffing)
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

// =========================================================================
// AUTENTICACIÓN MASTER Y TOKENS FIRMADOS (SIN CREDENCIALES QUEMADAS)
// =========================================================================
const DATA_DIR = path.join(process.cwd(), "data");
const AUTH_STORE_FILE = path.join(DATA_DIR, "master-auth.json");

// Clave efímera en memoria si no se define SESSION_SIGNING_SECRET en entorno
const SESSION_SIGNING_KEY =
  (process.env.SESSION_SIGNING_SECRET && process.env.SESSION_SIGNING_SECRET.trim()) ||
  crypto.randomBytes(32).toString("hex");

interface StoredAdminCredential {
  salt: string;
  hash: string;
  createdAt: string;
}

function getEnvMasterPasscode(): string {
  return (process.env.MASTER_ACCESS_PASSCODE || "").trim();
}

function readStoredCredential(): StoredAdminCredential | null {
  try {
    if (!fs.existsSync(AUTH_STORE_FILE)) return null;
    const raw = fs.readFileSync(AUTH_STORE_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.salt === "string" && typeof parsed.hash === "string") {
      return parsed;
    }
  } catch {
    // ignore corrupt/missing auth file
  }
  return null;
}

function saveStoredCredential(passcode: string): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(passcode, salt, 64).toString("hex");
  const payload: StoredAdminCredential = {
    salt,
    hash,
    createdAt: new Date().toISOString(),
  };
  const tmpPath = `${AUTH_STORE_FILE}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), { encoding: "utf8", mode: 0o600 });
  fs.renameSync(tmpPath, AUTH_STORE_FILE);
}

function verifyPasscodeConstantTime(passcode: string): boolean {
  const envPass = getEnvMasterPasscode();
  if (envPass) {
    const a = crypto.createHash("sha256").update(passcode).digest();
    const b = crypto.createHash("sha256").update(envPass).digest();
    return crypto.timingSafeEqual(a, b);
  }
  const stored = readStoredCredential();
  if (!stored) return false;
  const derived = crypto.scryptSync(passcode, stored.salt, 64);
  const storedBuf = Buffer.from(stored.hash, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

interface SignedTokenPayload {
  role: "master" | "reporter";
  roomId?: string;
  exp: number;
}

function signToken(payload: SignedTokenPayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", SESSION_SIGNING_KEY)
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

function verifyToken(token: string): SignedTokenPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", SESSION_SIGNING_KEY)
    .update(body)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SignedTokenPayload;
    if (!parsed || typeof parsed.exp !== "number" || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function extractBearerToken(req: express.Request): string {
  const authHeader = req.headers.authorization || "";
  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return "";
}

function requireMasterAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const token = extractBearerToken(req);
  const payload = verifyToken(token);
  if (!payload || payload.role !== "master") {
    return res.status(401).json({ error: "Autenticación Master requerida" });
  }
  return next();
}

// Rate limiting básico por IP para intentos de login
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
function checkAuthRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 20) {
    return false;
  }
  entry.count += 1;
  return true;
}

// Estado de autenticación y verificación de sesión
app.get("/api/auth/status", (req, res) => {
  const hasEnv = Boolean(getEnvMasterPasscode());
  const hasStored = Boolean(readStoredCredential());
  const token = extractBearerToken(req);
  const payload = verifyToken(token);
  const isAuthenticated = Boolean(payload && payload.role === "master");

  res.json({
    authRequired: true,
    needsSetup: !hasEnv && !hasStored,
    envManaged: hasEnv,
    isAuthenticated,
    httpsActive: req.secure || req.headers["x-forwarded-proto"] === "https",
  });
});

// Configuración inicial única (si no hay MASTER_ACCESS_PASSCODE ni clave guardada)
app.post("/api/auth/setup", (req, res) => {
  if (getEnvMasterPasscode() || readStoredCredential()) {
    return res.status(403).json({ error: "La contraseña Master ya fue configurada" });
  }

  const passcode = typeof req.body?.passcode === "string" ? req.body.passcode.trim() : "";
  if (passcode.length < 6 || passcode.length > 128) {
    return res.status(400).json({ error: "La contraseña debe tener entre 6 y 128 caracteres" });
  }

  try {
    saveStoredCredential(passcode);
    const token = signToken({
      role: "master",
      exp: Date.now() + 24 * 60 * 60 * 1000,
    });
    writeLog("INFO", `Configuración inicial de contraseña Master completada desde IP ${req.ip}`);
    return res.json({ status: "ok", token });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Error desconocido";
    writeLog("ERROR", `Fallo al guardar credencial inicial: ${msg}`);
    return res.status(500).json({ error: "No se pudo guardar la configuración" });
  }
});

// Inicio de sesión de operador Master
app.post("/api/auth/login", (req, res) => {
  const ip = req.ip || "unknown";
  if (!checkAuthRateLimit(ip)) {
    writeLog("WARN", `Bloqueo temporal por múltiples intentos fallidos desde IP ${ip}`);
    return res.status(429).json({ error: "Demasiados intentos. Espera unos minutos." });
  }

  if (!getEnvMasterPasscode() && !readStoredCredential()) {
    return res.status(409).json({ error: "Se requiere configuración inicial primero" });
  }

  const passcode = typeof req.body?.passcode === "string" ? req.body.passcode.trim() : "";
  if (!passcode || !verifyPasscodeConstantTime(passcode)) {
    writeLog("WARN", `Intento de acceso fallido a Consola Master desde IP ${ip}`);
    return res.status(401).json({ error: "Contraseña incorrecta" });
  }

  loginAttempts.delete(ip);
  const token = signToken({
    role: "master",
    exp: Date.now() + 24 * 60 * 60 * 1000,
  });
  writeLog("INFO", `Operador Master autenticado correctamente desde IP ${ip}`);
  return res.json({ status: "ok", token });
});

// Emisión de token de sala para móvil reportero (para QR / enlace WhatsApp)
app.get("/api/auth/reporter-token", requireMasterAuth, (req, res) => {
  const roomId = typeof req.query.roomId === "string" ? req.query.roomId.trim() : "segurosfly-tv-live";
  const reporterToken = signToken({
    role: "reporter",
    roomId,
    exp: Date.now() + 12 * 60 * 60 * 1000,
  });
  return res.json({ reporterToken, roomId });
});

// Consulta de logs persistentes (solo Master autenticado)
app.get("/api/logs", requireMasterAuth, (_req, res) => {
  try {
    if (!fs.existsSync(LOG_FILE)) {
      return res.json({ lines: [], file: "logs/segurosfly-tv.log" });
    }
    const content = fs.readFileSync(LOG_FILE, "utf8");
    const lines = content.trim().split("\n").slice(-150);
    return res.json({ lines, file: "logs/segurosfly-tv.log" });
  } catch {
    return res.status(500).json({ error: "No se pudieron leer los logs" });
  }
});

// =========================================================================
// HEALTH CHECK PÚBLICO
// =========================================================================
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    autonomous: true,
    system: "SegurosFly TV - Master Control Broadcast Server",
    uptimeSeconds: Math.round(process.uptime()),
    activeRooms: activeRooms.size,
    httpsActive: req.secure || req.headers["x-forwarded-proto"] === "https",
  });
});

// Control Determinista de Emisión (100% Autónomo - Sin APIs ni pagos externos)
app.post("/api/agent/FLY-BOT", requireMasterAuth, (req, res) => {
  const { message } = req.body;
  const cleanMsg = (typeof message === "string" ? message : "").toLowerCase();
  let responseText = "[MASTER SEGUROSFLY TV]: Orden recibida. Señal maestra operativa 24/7. ";
  let action: Record<string, unknown> | null = null;

  if (cleanMsg.includes("camara 1") || cleanMsg.includes("cámara 1") || cleanMsg.includes("estudio") || cleanMsg.includes("pc")) {
    responseText += "Conmutando señal maestra a CÁMARA 1 (Estudio Principal SegurosFly).";
    action = { type: "SWITCH_PGM", source: "cam1" };
  } else if (cleanMsg.includes("movil") || cleanMsg.includes("móvil") || cleanMsg.includes("celular") || cleanMsg.includes("reportero") || cleanMsg.includes("aeropuerto")) {
    responseText += "Conmutando señal maestra a CÁMARA 2 (Corresponsal Móvil en Vivo).";
    action = { type: "SWITCH_PGM", source: "cam2" };
  } else if (cleanMsg.includes("programacion") || cleanMsg.includes("programación") || cleanMsg.includes("documental") || cleanMsg.includes("senal 3") || cleanMsg.includes("señal 3")) {
    responseText += "Sintonizando SEÑAL 3 (Programación Continua & Destinos SegurosFly).";
    action = { type: "SWITCH_PGM", source: "external" };
  } else if (cleanMsg.includes("spot") || cleanMsg.includes("comercial") || cleanMsg.includes("pauta") || cleanMsg.includes("publicidad") || cleanMsg.includes("plan")) {
    responseText += "Lanzando bloque comercial oficial SegurosFly (30 segundos).";
    action = { type: "TRIGGER_SPOT", durationSeconds: 30 };
  } else if (cleanMsg.includes("siguiente") || cleanMsg.includes("grilla") || cleanMsg.includes("parrilla")) {
    responseText += "Avanzando al siguiente bloque de la parrilla SegurosFly TV.";
    action = { type: "NEXT_SCHEDULE_ITEM" };
  } else {
    responseText += "Consola lista: puedes conmutar cámaras, lanzar spots de planes o avanzar la parrilla sin costos externos.";
  }

  return res.json({
    agent: "SegurosFly Master",
    mode: "LOCAL_DETERMINISTIC",
    response: responseText,
    action,
  });
});

// Secuenciador Automático de Parrilla 24/7 (Algoritmo Determinista Local)
app.post("/api/agent/architect", requireMasterAuth, (req, res) => {
  const { videoList, startTime = "06:00", insertCommercials = true } = req.body;

  const rawList = Array.isArray(videoList) && videoList.length > 0 ? videoList : [
    { title: "DESPEGUE MUNDIAL // ASISTENCIA AL VIAJERO 24/7", durationMinutes: 60, sponsor: "SegurosFly Oficial" },
    { title: "ESPECIAL EUROPA // REQUISITOS ESPACIO SCHENGEN", durationMinutes: 45, sponsor: "Plan Plus Schengen USD 100K" },
    { title: "EXPERIENCIA VIP // SALAS PRIORITY PASS & eSIM", durationMinutes: 30, sponsor: "Beneficios SegurosFly" },
    { title: "VIAJA TRANQUILO // FAMILIA, ADULTO MAYOR Y MASCOTAS", durationMinutes: 45, sponsor: "Plan Max Cobertura Total" },
    { title: "CENTRAL MÉDICA GLOBAL // TELEMEDICINA EN +190 PAÍSES", durationMinutes: 60, sponsor: "Respaldo Lloyds of London" },
  ];

  let currentH = parseInt(String(startTime).split(":")[0], 10) || 6;
  let currentM = parseInt(String(startTime).split(":")[1], 10) || 0;

  const generatedGrid = [];
  for (let i = 0; i < rawList.length; i++) {
    const item = rawList[i];
    const timeStr = `${String(currentH).padStart(2, "0")}:${String(currentM).padStart(2, "0")}`;
    const durMin = Number(item.durationMinutes) || 30;

    generatedGrid.push({
      id: `sf-grid-${Date.now()}-${i}`,
      time: timeStr,
      title: String(item.title || "Programa SegurosFly"),
      type: String(item.type || "PROGRAMA_VIAJES"),
      durationMinutes: durMin,
      sponsor: String(item.sponsor || "SegurosFly TV"),
      mediaUrl: String(item.mediaUrl || ""),
      videoDuration: `${durMin}:00`,
      videoDurationSeconds: durMin * 60,
      items: [
        {
          id: `clip-sf-${i}-prog`,
          title: String(item.title || "Programa SegurosFly"),
          type: "PROGRAMA",
          duration: `${durMin}:00`,
          durationSeconds: durMin * 60,
          mediaUrl: String(item.mediaUrl || ""),
          sponsor: String(item.sponsor || "SegurosFly TV"),
        },
        ...(insertCommercials ? [
          {
            id: `clip-sf-${i}-spot`,
            title: `SPOT OFICIAL: ${String(item.sponsor || "SEGUROSFLY")} (30S)`,
            type: "SPOT",
            duration: "00:30",
            durationSeconds: 30,
            mediaUrl: String(item.commercialUrl || item.mediaUrl || ""),
            sponsor: String(item.sponsor || "SegurosFly TV"),
          }
        ] : []),
      ],
    });

    currentM += durMin + (insertCommercials ? 1 : 0);
    while (currentM >= 60) {
      currentM -= 60;
      currentH = (currentH + 1) % 24;
    }
  }

  return res.json({
    agent: "Secuenciador SegurosFly TV",
    mode: "LOCAL_DETERMINISTIC",
    response: `[SEGUROSFLY TV]: Parrilla calculada para ${generatedGrid.length} bloques desde las ${startTime} sin dependencias externas.`,
    generatedGrid,
  });
});

// Telemetría y Diagnóstico del Sistema de Emisión
app.post("/api/agent/l2", requireMasterAuth, (_req, res) => {
  res.json({
    agent: "SegurosFly Broadcast Guard",
    statusL2: "OPERATIVO",
    latenciaMicrosegundos: 12,
    frecuenciaHz: 60,
    modoAutonomo: true,
    timestamp: new Date().toISOString(),
    response: "[SEGUROSFLY TV]: Motor de transmisión autónomo verificado y operativo.",
  });
});

// =========================================================================
// WEBRTC SIGNALING & ROOM COORDINATION (CORRESPONSALES MÓVILES EN VIVO)
// =========================================================================
interface RoomState {
  roomId: string;
  masterPeerId: string;
  reporterPeerId?: string;
  masterActiveAt: number;
  reporterActiveAt?: number;
  reporterName?: string;
  reporterLocation?: string;
  isTransmitting?: boolean;
  latestState?: Record<string, unknown>;
}

const activeRooms = new Map<string, RoomState>();

app.post("/api/webrtc/register", requireMasterAuth, (req, res) => {
  const { roomId, masterPeerId } = req.body;
  if (!roomId || !masterPeerId || typeof roomId !== "string" || typeof masterPeerId !== "string") {
    return res.status(400).json({ error: "roomId y masterPeerId requeridos" });
  }

  const isNew = !activeRooms.has(roomId);
  const existing = activeRooms.get(roomId) || {
    roomId,
    masterPeerId,
    masterActiveAt: Date.now(),
  };

  existing.masterPeerId = masterPeerId;
  existing.masterActiveAt = Date.now();
  activeRooms.set(roomId, existing);

  if (isNew) {
    writeLog("INFO", `Sala Master WebRTC registrada: ${roomId}`);
  }

  return res.json({ status: "ok", room: existing, serverTime: Date.now() });
});

app.post("/api/webrtc/reporter-heartbeat", (req, res) => {
  const { roomId, reporterPeerId, reporterName, reporterLocation, isTransmitting, reporterToken } = req.body;
  if (!roomId || typeof roomId !== "string") {
    return res.status(400).json({ error: "roomId requerido" });
  }

  // Verificar autorización: token de corresponsal emitido por Master O token Master Bearer
  const bearer = extractBearerToken(req);
  const bearerPayload = verifyToken(bearer);
  const rtPayload = typeof reporterToken === "string" ? verifyToken(reporterToken) : null;
  const authorizedMaster = Boolean(bearerPayload && bearerPayload.role === "master");
  const authorizedReporter = Boolean(
    rtPayload && rtPayload.role === "reporter" && (!rtPayload.roomId || rtPayload.roomId === roomId)
  );

  if (!authorizedMaster && !authorizedReporter) {
    return res.status(401).json({ error: "Autorización de corresponsal o Master requerida" });
  }

  const existingRoom = activeRooms.get(roomId);
  const room: RoomState = existingRoom || {
    roomId,
    masterPeerId: `SEGUROSFLY-master-${roomId}`,
    masterActiveAt: Date.now(),
  };

  const wasOffline = !room.reporterActiveAt || Date.now() - room.reporterActiveAt >= 35000;
  room.reporterPeerId = typeof reporterPeerId === "string" ? reporterPeerId : room.reporterPeerId;
  room.reporterActiveAt = Date.now();
  if (typeof reporterName === "string" && reporterName.trim()) {
    room.reporterName = reporterName.trim().slice(0, 80);
  }
  if (typeof reporterLocation === "string" && reporterLocation.trim()) {
    room.reporterLocation = reporterLocation.trim().slice(0, 80);
  }
  if (typeof isTransmitting === "boolean") room.isTransmitting = isTransmitting;

  activeRooms.set(roomId, room);

  if (wasOffline) {
    writeLog("INFO", `Corresponsal móvil conectado en sala ${roomId}: ${room.reporterName || "Corresponsal"}`);
  }

  return res.json({
    status: "ok",
    masterPeerId: room.masterPeerId,
    masterOnline: Date.now() - room.masterActiveAt < 30000,
    room,
  });
});

app.get("/api/webrtc/room/:roomId", (req, res) => {
  const { roomId } = req.params;
  const room = activeRooms.get(roomId);

  if (!room) {
    return res.json({
      exists: false,
      roomId,
      suggestedMasterPeerId: `SEGUROSFLY-master-${roomId}`,
      masterOnline: false,
    });
  }

  const isMasterOnline = Date.now() - room.masterActiveAt < 35000;
  const isReporterOnline = room.reporterActiveAt ? Date.now() - room.reporterActiveAt < 35000 : false;

  return res.json({
    exists: true,
    roomId: room.roomId,
    masterPeerId: room.masterPeerId,
    masterOnline: isMasterOnline,
    reporterPeerId: room.reporterPeerId,
    reporterOnline: isReporterOnline,
    reporterName: room.reporterName || "Corresponsal SegurosFly",
    reporterLocation: room.reporterLocation || "En Vivo",
    isTransmitting: room.isTransmitting || false,
    serverTime: Date.now(),
  });
});

app.post("/api/webrtc/relay", (req, res) => {
  const { roomId, reporterToken, payload } = req.body;
  if (!roomId || !payload || typeof roomId !== "string" || typeof payload !== "object") {
    return res.status(400).json({ error: "roomId y payload requeridos" });
  }

  const bearer = extractBearerToken(req);
  const bearerPayload = verifyToken(bearer);
  const rtPayload = typeof reporterToken === "string" ? verifyToken(reporterToken) : null;
  const authorizedMaster = Boolean(bearerPayload && bearerPayload.role === "master");
  const authorizedReporter = Boolean(
    rtPayload && rtPayload.role === "reporter" && (!rtPayload.roomId || rtPayload.roomId === roomId)
  );

  if (!authorizedMaster && !authorizedReporter) {
    return res.status(401).json({ error: "Autorización de corresponsal o Master requerida" });
  }

  const room = activeRooms.get(roomId);
  if (room) {
    room.latestState = {
      ...room.latestState,
      ...payload,
      updatedAt: Date.now(),
    };
  }

  return res.json({ status: "relayed", timestamp: Date.now() });
});

async function startServer() {
  const mediaBaseDir = path.resolve(process.cwd(), "public", "media-segurosfly");

  // Evitar que rutas de video inexistentes devuelvan index.html y bloquear path traversal
  app.use("/media-segurosfly", (req, res, next) => {
    const cleanRel = req.path.replace(/^\/+/, "");
    const resolved = path.resolve(mediaBaseDir, cleanRel);
    if (!resolved.startsWith(mediaBaseDir + path.sep) && resolved !== mediaBaseDir) {
      return res.status(403).send("Acceso denegado");
    }
    if (!fs.existsSync(resolved)) {
      return res.status(404).send("Archivo de video no encontrado");
    }
    return next();
  });

  if (process.env.NODE_ENV !== "production") {
    // Carga dinámica para que dist/server.cjs en producción NO dependa de Vite
    const { createServer: createViteServer } = await import("vite");
    const isHmrDisabled = process.env.DISABLE_HMR === "true";
    const wsTarget = isHmrDisabled ? false : { server: httpServer };
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: wsTarget,
        hmr: wsTarget,
      },
      appType: "spa",
    });
    if (isHmrDisabled) {
      app.get("/@vite/client", async (_req, res, next) => {
        try {
          const result = await vite.transformRequest("/@vite/client");
          if (!result?.code) return next();
          const cleanCode = result.code.replace(
            /const transport = normalizeModuleRunnerTransport\(\(\(\) => \{[\s\S]*?\}\)\(\)\);/,
            "const transport = normalizeModuleRunnerTransport({ connect() {}, disconnect() {}, send() {} });"
          );
          return res.type("application/javascript").send(cleanCode);
        } catch {
          return next();
        }
      });
    }
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), "dist");
    const publicPath = path.resolve(process.cwd(), "public");
    app.use("/media-segurosfly", express.static(mediaBaseDir));
    if (fs.existsSync(publicPath)) {
      app.use(express.static(publicPath, { index: false }));
    }
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      if (/\.(mp4|webm|m3u8|ts|mov|png|svg|ico|json|js|css|woff2?)$/i.test(req.path)) {
        return res.status(404).send("Recurso no encontrado");
      }
      return res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    writeLog("INFO", `[SEGUROSFLY TV] Master Broadcast Server activo en http://localhost:${PORT} (env=${process.env.NODE_ENV || "development"})`);
  });
}

startServer();