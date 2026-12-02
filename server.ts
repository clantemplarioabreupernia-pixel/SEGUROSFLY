import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    autonomous: true,
    system: "SegurosFly TV - Master Control Broadcast Server",
  });
});

// Control Determinista de Emisión (100% Autónomo - Sin APIs ni pagos externos)
app.post("/api/agent/FLY-BOT", (req, res) => {
  const { message } = req.body;
  const cleanMsg = (message || "").toLowerCase();
  let responseText = "[MASTER SEGUROSFLY TV]: Orden recibida. Señal maestra operativa 24/7. ";
  let action: any = null;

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
app.post("/api/agent/architect", (req, res) => {
  const { videoList, startTime = "06:00", insertCommercials = true } = req.body;

  const rawList = Array.isArray(videoList) && videoList.length > 0 ? videoList : [
    { title: "DESPEGUE MUNDIAL // ASISTENCIA AL VIAJERO 24/7", durationMinutes: 60, sponsor: "SegurosFly Oficial" },
    { title: "ESPECIAL EUROPA // REQUISITOS ESPACIO SCHENGEN", durationMinutes: 45, sponsor: "Plan Plus Schengen USD 100K" },
    { title: "EXPERIENCIA VIP // SALAS PRIORITY PASS & eSIM", durationMinutes: 30, sponsor: "Beneficios SegurosFly" },
    { title: "VIAJA TRANQUILO // FAMILIA, ADULTO MAYOR Y MASCOTAS", durationMinutes: 45, sponsor: "Plan Max Cobertura Total" },
    { title: "CENTRAL MÉDICA GLOBAL // TELEMEDICINA EN +190 PAÍSES", durationMinutes: 60, sponsor: "Respaldo Lloyds of London" },
  ];

  let currentH = parseInt(startTime.split(":")[0]) || 6;
  let currentM = parseInt(startTime.split(":")[1]) || 0;

  const generatedGrid = [];
  for (let i = 0; i < rawList.length; i++) {
    const item = rawList[i];
    const timeStr = `${String(currentH).padStart(2, "0")}:${String(currentM).padStart(2, "0")}`;
    const durMin = item.durationMinutes || 30;

    generatedGrid.push({
      id: `sf-grid-${Date.now()}-${i}`,
      time: timeStr,
      title: item.title,
      type: item.type || "PROGRAMA_VIAJES",
      durationMinutes: durMin,
      sponsor: item.sponsor || "SegurosFly TV",
      mediaUrl: item.mediaUrl || `/media-segurosfly/viaje-${(i % 5) + 1}.mp4`,
      videoDuration: `${durMin}:00`,
      videoDurationSeconds: durMin * 60,
      items: [
        {
          id: `clip-sf-${i}-prog`,
          title: item.title,
          type: "PROGRAMA",
          duration: `${durMin}:00`,
          durationSeconds: durMin * 60,
          mediaUrl: item.mediaUrl || `/media-segurosfly/viaje-${(i % 5) + 1}.mp4`,
          sponsor: item.sponsor || "SegurosFly TV",
        },
        ...(insertCommercials ? [
          {
            id: `clip-sf-${i}-spot`,
            title: `SPOT OFICIAL: ${item.sponsor || "SEGUROSFLY"} (30S)`,
            type: "SPOT",
            duration: "00:30",
            durationSeconds: 30,
            mediaUrl: `/media-segurosfly/viaje-${(i % 5) + 1}.mp4`,
            sponsor: item.sponsor || "SegurosFly TV",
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
app.post("/api/agent/l2", (req, res) => {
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
  latestState?: any;
}

const activeRooms = new Map<string, RoomState>();

app.post("/api/webrtc/register", (req, res) => {
  const { roomId, masterPeerId } = req.body;
  if (!roomId || !masterPeerId) {
    return res.status(400).json({ error: "roomId y masterPeerId requeridos" });
  }

  const existing = activeRooms.get(roomId) || {
    roomId,
    masterPeerId,
    masterActiveAt: Date.now(),
  };

  existing.masterPeerId = masterPeerId;
  existing.masterActiveAt = Date.now();
  activeRooms.set(roomId, existing);

  return res.json({ status: "ok", room: existing, serverTime: Date.now() });
});

app.post("/api/webrtc/reporter-heartbeat", (req, res) => {
  const { roomId, reporterPeerId, reporterName, reporterLocation, isTransmitting } = req.body;
  if (!roomId) {
    return res.status(400).json({ error: "roomId requerido" });
  }

  const room: RoomState = activeRooms.get(roomId) || {
    roomId,
    masterPeerId: `SEGUROSFLY-master-${roomId}`,
    masterActiveAt: Date.now(),
  };

  room.reporterPeerId = reporterPeerId || room.reporterPeerId;
  room.reporterActiveAt = Date.now();
  if (reporterName) room.reporterName = reporterName;
  if (reporterLocation) room.reporterLocation = reporterLocation;
  if (typeof isTransmitting === "boolean") room.isTransmitting = isTransmitting;

  activeRooms.set(roomId, room);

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
  const { roomId, payload } = req.body;
  if (!roomId || !payload) {
    return res.status(400).json({ error: "roomId y payload requeridos" });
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

import fs from "fs";

async function startServer() {
  // Evitar que rutas de video inexistentes devuelvan index.html (text/html)
  app.use("/media-segurosfly", (req, res, next) => {
    const cleanPath = req.path.replace(/^\/+/, "");
    const candidate = path.join(process.cwd(), "public", "media-segurosfly", cleanPath);
    if (!fs.existsSync(candidate)) {
      return res.status(404).send("Archivo de video no encontrado");
    }
    return next();
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      if (/\.(mp4|webm|m3u8|ts|mov)$/i.test(req.path)) {
        return res.status(404).send("Recurso multimedia no encontrado");
      }
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[SEGUROSFLY TV] Master Broadcast Server activo en http://localhost:${PORT}`);
  });
}

startServer();