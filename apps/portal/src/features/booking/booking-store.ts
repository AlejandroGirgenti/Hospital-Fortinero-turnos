import { create } from "zustand";

interface BookingState {
  dayId: string | null;
  time: string | null;
  selectDay: (dayId: string) => void;
  selectTime: (time: string) => void;
  reset: () => void;
}

/** Estado de interfaz de la reserva. Los datos del servidor viven en TanStack Query. */
export const useBookingStore = create<BookingState>((set) => ({
  dayId: null,
  time: null,
  // Cambiar de día descarta el horario elegido: pertenecía a otro día.
  selectDay: (dayId) => set({ dayId, time: null }),
  selectTime: (time) => set({ time }),
  reset: () => set({ dayId: null, time: null }),
}));
