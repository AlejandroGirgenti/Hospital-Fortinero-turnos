// Datos ficticios hasta que la API de agendas exista (Fase 1).
export interface DemoDay {
  id: string;
  weekday: string;
  day: number;
  unavailable?: boolean;
  slots: Array<{ time: string; busy?: boolean }>;
}

export const DEMO_DAYS: DemoDay[] = [
  {
    id: "2026-12-16",
    weekday: "Mié",
    day: 16,
    slots: [{ time: "09:00" }, { time: "09:30", busy: true }, { time: "10:00" }, { time: "10:30" }],
  },
  {
    id: "2026-12-17",
    weekday: "Jue",
    day: 17,
    slots: [{ time: "11:00" }, { time: "11:30" }, { time: "12:00", busy: true }],
  },
  { id: "2026-12-18", weekday: "Vie", day: 18, unavailable: true, slots: [] },
  {
    id: "2026-12-21",
    weekday: "Lun",
    day: 21,
    slots: [{ time: "08:30" }, { time: "09:00" }, { time: "09:30" }],
  },
];
