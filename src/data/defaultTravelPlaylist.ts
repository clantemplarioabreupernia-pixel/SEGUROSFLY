import { ScheduleItem } from '../types';

export interface TravelCapsuleSlot {
  index: number;
  id: string;
  fileName: string;
  mediaUrl: string;
  title: string;
  subtitle: string;
  destination: string;
  duration: string;
  durationSeconds: number;
  time: string;
  sponsor: string;
  type: ScheduleItem['type'];
}

export const DEFAULT_TRAVEL_PLAYLIST: TravelCapsuleSlot[] = [
  {
    index: 1,
    id: 'travel-slot-1',
    fileName: 'viaje-1.mp4',
    mediaUrl: '/media-segurosfly/viaje-1.mp4',
    title: 'CRÓNICAS DEL MUNDO I // GRANDES TRAVESÍAS HISTÓRICAS',
    subtitle: 'ASISTENCIA MÉDICA INTERNACIONAL 24/7 • DESDE USD $0.99/DÍA',
    destination: 'EUROPA & RUTAS TRANSATLÁNTICAS',
    duration: '04:30',
    durationSeconds: 270,
    time: '06:00',
    sponsor: 'PLAN SMART SEGUROSFLY (USD 60K)',
    type: 'DOCUMENTAL',
  },
  {
    index: 2,
    id: 'travel-slot-2',
    fileName: 'viaje-2.mp4',
    mediaUrl: '/media-segurosfly/viaje-2.mp4',
    title: 'CRÓNICAS DEL MUNDO II // CAPITALES DE EUROPA & SCHENGEN',
    subtitle: 'CERTIFICADO MIGRATORIO SCHENGEN AL INSTANTE • COBERTURA +190 PAÍSES',
    destination: 'PARÍS • MADRID • ROMA • VIENA',
    duration: '04:30',
    durationSeconds: 270,
    time: '06:05',
    sponsor: 'PLAN PLUS SCHENGEN (USD 100K)',
    type: 'DOCUMENTAL',
  },
  {
    index: 3,
    id: 'travel-slot-3',
    fileName: 'viaje-3.mp4',
    mediaUrl: '/media-segurosfly/viaje-3.mp4',
    title: 'CRÓNICAS DEL MUNDO III // EXPEDICIONES TRANSOCEÁNICAS',
    subtitle: 'EQUIPAJE PROTEGIDO • DEMORAS DE VUELO & SALAS PRIORITY PASS',
    destination: 'AMÉRICA • ASIA • PACÍFICO',
    duration: '04:30',
    durationSeconds: 270,
    time: '06:10',
    sponsor: 'PLAN MAX COBERTURA TOTAL (USD 200K)',
    type: 'CINE_CLASICO',
  },
  {
    index: 4,
    id: 'travel-slot-4',
    fileName: 'viaje-4.mp4',
    mediaUrl: '/media-segurosfly/viaje-4.mp4',
    title: 'CRÓNICAS DEL MUNDO IV // AEROPUERTOS & CONECTIVIDAD GLOBAL',
    subtitle: 'eSIM INCLUIDA AL ATERRIZAR • TELEMEDICINA EN ESPAÑOL 24/7',
    destination: 'TERMINALES INTERNACIONALES',
    duration: '04:30',
    durationSeconds: 270,
    time: '06:15',
    sponsor: 'EXPERIENCIA VIP SEGUROSFLY',
    type: 'CULTURA',
  },
  {
    index: 5,
    id: 'travel-slot-5',
    fileName: 'viaje-5.mp4',
    mediaUrl: '/media-segurosfly/viaje-5.mp4',
    title: 'CRÓNICAS DEL MUNDO V // LA VUELTA AL MUNDO SIN SOBRESALTOS',
    subtitle: "RESPALDO KORIS GENERAL INSURANCE & LLOYD'S OF LONDON",
    destination: 'COBERTURA MUNDIAL 24/7',
    duration: '04:30',
    durationSeconds: 270,
    time: '06:20',
    sponsor: 'SEGUROSFLY TV • WHATSAPP +1 936 548 6775',
    type: 'ESPECIAL',
  },
];

export function buildDefaultTravelScheduleItems(): ScheduleItem[] {
  const todayStr = new Date().toISOString().split('T')[0];
  return DEFAULT_TRAVEL_PLAYLIST.map((slot) => ({
    id: slot.id,
    dayOffset: 0,
    dateStr: todayStr,
    time: slot.time,
    title: slot.title,
    type: slot.type,
    description: `${slot.destination} — ${slot.subtitle}`,
    sponsor: slot.sponsor,
    mediaUrl: slot.mediaUrl,
    videoFileName: slot.fileName,
    videoDuration: slot.duration,
    videoDurationSeconds: slot.durationSeconds,
    items: [
      {
        id: `clip-${slot.id}`,
        title: slot.title,
        type: 'DOCUMENTAL',
        duration: slot.duration,
        durationSeconds: slot.durationSeconds,
        mediaUrl: slot.mediaUrl,
        videoFileName: slot.fileName,
        sponsor: slot.sponsor,
      },
    ],
  }));
}
