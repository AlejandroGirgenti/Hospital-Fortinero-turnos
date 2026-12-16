import { useQuery } from "@tanstack/react-query";
import {
  PATIENT_CANCELLATION_WINDOW_HOURS,
  policiesSchema,
  type PoliciesResponse,
} from "@fortinero/schemas";
import { getJson } from "./http";

const FALLBACK: PoliciesResponse = {
  patientCancellationWindowHours: PATIENT_CANCELLATION_WINDOW_HOURS,
};

/**
 * Políticas vigentes según la API. Mientras carga, o si la API no responde,
 * se usa la constante compartida: la pantalla nunca queda en blanco.
 */
export function usePolicies(): PoliciesResponse {
  const { data } = useQuery({
    queryKey: ["policies"],
    queryFn: () => getJson("/api/v1/policies", policiesSchema),
  });
  return data ?? FALLBACK;
}
