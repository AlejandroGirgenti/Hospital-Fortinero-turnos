import {
  appointmentViewSchema,
  practitionerSummarySchema,
  slotsResponseSchema,
  specialtySchema,
  type BookAppointmentRequest,
} from "@fortinero/schemas";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { getJson, postJson } from "../../shared/api/http";
import { PRIVATE_DATA_KEY } from "../../shared/api/query-keys";

export const slotsKey = (practitionerId: string) =>
  [...PRIVATE_DATA_KEY, "slots", practitionerId] as const;

/** Catálogo público: se puede mirar sin iniciar sesión. */
export function useSpecialties() {
  return useQuery({
    queryKey: ["specialties"],
    queryFn: () => getJson("/api/v1/specialties", z.array(specialtySchema)),
    staleTime: 10 * 60_000,
  });
}

export function usePractitioners(specialtyId: string) {
  return useQuery({
    queryKey: ["practitioners", specialtyId],
    queryFn: () =>
      getJson(
        `/api/v1/practitioners?specialtyId=${encodeURIComponent(specialtyId)}`,
        z.array(practitionerSummarySchema),
      ),
    enabled: specialtyId !== "",
    staleTime: 10 * 60_000,
  });
}

/** Horarios libres: cambian a cada minuto, así que no se reutilizan datos viejos. */
export function useSlots(practitionerId: string) {
  return useQuery({
    queryKey: slotsKey(practitionerId),
    queryFn: () => getJson(`/api/v1/practitioners/${practitionerId}/slots`, slotsResponseSchema),
    enabled: practitionerId !== "",
    staleTime: 0,
  });
}

export function useBookAppointment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: BookAppointmentRequest) =>
      postJson("/api/v1/appointments", request, appointmentViewSchema),
    onSettled: (_data, _error, request) => {
      // Gane o pierda la carrera por el horario, los horarios libres y "Mis turnos" cambiaron.
      void queryClient.invalidateQueries({ queryKey: slotsKey(request.practitionerId) });
      void queryClient.invalidateQueries({ queryKey: [...PRIVATE_DATA_KEY, "appointments"] });
    },
  });
}
