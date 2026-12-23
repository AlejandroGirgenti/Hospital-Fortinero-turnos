import { loginSchema } from "@fortinero/schemas";
import { Button, Callout, Card, TextField } from "@fortinero/ui";
import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { ApiError } from "../../shared/api/http";
import { useLogin, useSession } from "./session";

/** Solo se vuelve a rutas internas: nunca a una dirección que venga de afuera. */
function safeReturnPath(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from;
  return typeof from === "string" && from.startsWith("/") && !from.startsWith("//") ? from : "/";
}

function loginErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 429)
      return "Hiciste demasiados intentos. Esperá un minuto y probá de nuevo.";
    if (error.status === 401) return error.message;
    if (error.status === undefined) return error.message;
  }
  return "No pudimos iniciar sesión. Intentá de nuevo en unos minutos.";
}

export function LoginPage() {
  const session = useSession();
  const login = useLogin();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  if (session.data) return <Navigate to={safeReturnPath(location.state)} replace />;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = loginSchema.safeParse({ email: email.trim(), password, app: "portal" });
    if (!parsed.success) {
      const errors: { email?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === "email" || field === "password") errors[field] ??= issue.message;
      }
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    login.mutate(
      { email: parsed.data.email, password: parsed.data.password },
      { onSuccess: () => void navigate(safeReturnPath(location.state), { replace: true }) },
    );
  };

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6">
      <h1 className="font-display text-3xl font-bold text-ink-900">Ingresar</h1>
      <Card>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          {login.isError ? <Callout tone="danger">{loginErrorMessage(login.error)}</Callout> : null}
          <TextField
            label="Correo electrónico"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={fieldErrors.email}
          />
          <TextField
            label="Contraseña"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={fieldErrors.password}
          />
          <Button type="submit" disabled={login.isPending}>
            {login.isPending ? "Ingresando…" : "Ingresar"}
          </Button>
        </form>
      </Card>
      <p className="text-[13px] text-ink-500">
        Proyecto de demostración: usá una cuenta de prueba (ver el README del repositorio).
      </p>
    </div>
  );
}
