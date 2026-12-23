import { appointmentViewSchema } from "@fortinero/schemas";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { getJson, postJson } from "../../shared/api/http";
import { PRIVATE_DATA_KEY } from "../../shared/api/query-keys";

const APPOINTMENTS_KEY = [...PRIVATE_DATA_KEY, "appointments"] as const;

export function useMyAppointments() {
  return useQuery({
    queryKey: APPOINTMENTS_KEY,
    queryFn: () => getJson("/api/v1/appointments/mine", z.array(appointmentViewSchema)),
    staleTime: 0,
  });
}

export function useCancelAppointment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      postJson(`/api/v1/appointments/${id}/cancel`, undefined, appointmentViewSchema),
    // Con éxito o con rechazo (por ejemplo, "faltan menos de 24 h"), la lista real manda.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: APPOINTMENTS_KEY });
      // Cancelar libera el horario: las agendas ya cargadas dejaron de ser válidas.
      void queryClient.invalidateQueries({ queryKey: [...PRIVATE_DATA_KEY, "slots"] });
    },
  });
}
