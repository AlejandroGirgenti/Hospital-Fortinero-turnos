import { authResponseSchema, type LoginRequest, type SessionUser } from "@fortinero/schemas";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, getJson, postEmpty, postJson } from "../../shared/api/http";
import { PRIVATE_DATA_KEY } from "../../shared/api/query-keys";

export const SESSION_KEY = ["session"] as const;

/**
 * Persona con sesión iniciada, o `null` si no la hay. Un 401 no es un error:
 * es el estado "visitante". El cliente HTTP ya intentó renovar la sesión antes.
 */
export function useSession() {
  return useQuery({
    queryKey: SESSION_KEY,
    queryFn: async (): Promise<SessionUser | null> => {
      try {
        return (await getJson("/api/v1/auth/me", authResponseSchema)).user;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    retry: false,
    staleTime: 5 * 60_000,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (credentials: Pick<LoginRequest, "email" | "password">) =>
      postJson("/api/v1/auth/login", { ...credentials, app: "portal" }, authResponseSchema),
    onSuccess: ({ user }) => {
      queryClient.setQueryData(SESSION_KEY, user);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => postEmpty("/api/v1/auth/logout"),
    // Aunque el servidor no responda, en este navegador la sesión se da por cerrada.
    onSettled: () => {
      queryClient.removeQueries({ queryKey: PRIVATE_DATA_KEY });
      queryClient.setQueryData(SESSION_KEY, null);
    },
  });
}
