import { createParamDecorator, SetMetadata, type ExecutionContext } from "@nestjs/common";
import type { Permission } from "@fortinero/schemas";
import type { AuthenticatedRequest, AuthUser } from "./auth.types";

export const IS_PUBLIC = "isPublic";
export const REQUIRED_PERMISSION = "requiredPermission";

/** Las rutas son privadas por defecto: solo las marcadas con `@Public()` no piden sesión. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Exige que el rol de la persona tenga este permiso (ver `PERMISSIONS`). */
export const RequirePermission = (permission: Permission) =>
  SetMetadata(REQUIRED_PERMISSION, permission);

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser | undefined => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    return request.user;
  },
);

export type { AuthUser };
