import { Channel, ChannelCategory } from '../types';

export interface CategoryTab {
  id: ChannelCategory;
  label: string;
  icon: string;
  description: string;
}

export const CHANNEL_CATEGORIES: CategoryTab[] = [
  { id: 'TODOS', label: 'TODAS LAS SEÑALES SEGUROSFLY', icon: '✈️', description: 'Parrilla oficial de asistencia al viajero y beneficios VIP' },
  { id: 'INSTITUCIONAL', label: 'SPOTS & PLANES SEGUROSFLY', icon: '🛡️', description: 'Tarifas desde $0.99/día y respaldo Lloyds' },
  { id: 'GLOBAL', label: 'EUROPA & ESPACIO SCHENGEN', icon: '🇪🇺', description: 'Requisitos migratorios y certificados digitales' },
  { id: 'NOTICIAS', label: 'AEROPUERTOS, eSIM & SALAS VIP', icon: '💎', description: 'Conectividad eSIM y Priority Pass por demoras' },
  { id: 'CULTURA', label: 'FAMILIA & MASCOTAS EN RUTA', icon: '🐾', description: 'Asistencia veterinaria y adulto mayor' },
  { id: 'CIENCIA', label: 'CENTRAL MÉDICA 24/7', icon: '🏥', description: 'Telemedicina en español en +190 países' },
];

export const CURATED_CHANNELS: Channel[] = [
  {
    id: 'sf-matriz',
    name: 'SegurosFly TV // Señal Matriz 24/7',
    category: 'INSTITUCIONAL',
    description: 'Más que un seguro de viaje: volver con historias, no con sustos. Desde $0.99/día.',
    url: '/media-segurosfly/viaje-1.mp4',
    streamUrl: '/media-segurosfly/viaje-1.mp4',
    fallbackUrl: '/media-segurosfly/viaje-1.mp4',
    badge: '✈️ SEÑAL OFICIAL',
    country: '+190 Países',
  },
  {
    id: 'sf-schengen',
    name: 'Especial Europa & Requisito Schengen',
    category: 'GLOBAL',
    description: 'Cumple al 100% los requisitos migratorios de Europa con emisión digital.',
    url: '/media-segurosfly/viaje-2.mp4',
    streamUrl: '/media-segurosfly/viaje-2.mp4',
    fallbackUrl: '/media-segurosfly/viaje-2.mp4',
    badge: '🇪🇺 SCHENGEN',
    country: 'Unión Europea',
  },
  {
    id: 'sf-vip',
    name: 'Experiencia VIP // eSIM + Salas Priority Pass',
    category: 'NOTICIAS',
    description: 'Datos eSIM al aterrizar y salas VIP gratis si tu vuelo se demora +60 min.',
    url: '/media-segurosfly/viaje-4.mp4',
    streamUrl: '/media-segurosfly/viaje-4.mp4',
    fallbackUrl: '/media-segurosfly/viaje-4.mp4',
    badge: '💎 VIP & eSIM',
    country: 'Global',
  },
];








