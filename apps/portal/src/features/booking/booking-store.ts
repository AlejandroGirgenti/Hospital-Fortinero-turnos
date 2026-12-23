import { create } from "zustand";

interface BookingState {
  specialtyId: string;
  practitionerId: string;
  /** Día calendario del hospital, `YYYY-MM-DD`. */
  dayKey: string | null;
  /** Inicio del horario elegido (ISO). */
  startsAt: string | null;
  reason: string;
  selectSpecialty: (specialtyId: string) => void;
  selectPractitioner: (practitionerId: string) => void;
  selectDay: (dayKey: string) => void;
  selectSlot: (startsAt: string) => void;
  clearSlot: () => void;
  setReason: (reason: string) => void;
  reset: () => void;
}

const EMPTY = { specialtyId: "", practitionerId: "", dayKey: null, startsAt: null, reason: "" };

/**
 * Estado de interfaz de la reserva: qué eligió la persona. Cada elección descarta las
 * que dependían de la anterior. Los datos del servidor viven en TanStack Query.
 */
export const useBookingStore = create<BookingState>((set) => ({
  ...EMPTY,
  selectSpecialty: (specialtyId) => set({ ...EMPTY, specialtyId }),
  selectPractitioner: (practitionerId) => set({ practitionerId, dayKey: null, startsAt: null }),
  selectDay: (dayKey) => set({ dayKey, startsAt: null }),
  selectSlot: (startsAt) => set({ startsAt }),
  clearSlot: () => set({ startsAt: null }),
  setReason: (reason) => set({ reason }),
  reset: () => set(EMPTY),
}));
