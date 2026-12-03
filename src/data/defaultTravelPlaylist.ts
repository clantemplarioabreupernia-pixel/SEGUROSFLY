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

export const DEFAULT_TRAVEL_PLAYLIST: TravelCapsuleSlot[] = [];

export function buildDefaultTravelScheduleItems(): ScheduleItem[] {
  return [];
}
