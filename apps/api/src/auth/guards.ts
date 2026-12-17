import {
  CanActivate,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
  type ExecutionContext,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { can, roleSchema, type Permission } from "@fortinero/schemas";
import type { Env } from "../config/env";
import { ENV } from "../config/env.module";
import { ACCESS_COOKIE } from "./auth.constants";
import { IS_PUBLIC, REQUIRED_PERMISSION } from "./auth.decorators";
import type { AccessTokenPayload, AuthenticatedRequest } from "./auth.types";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Defensa contra CSRF para peticiones que cambian datos. Las cookies de sesión son
 * SameSite, y además se rechaza cualquier origen que no esté en la lista permitida.
 * Una petición sin cabecera `Origin` no viene de un navegador en otro sitio
 * (curl, pruebas, servidor a servidor), y esas no llevan cookies ajenas.
 */
@Injectable()
export class OriginGuard implements CanActivate {
  constructor(@Inject(ENV) private readonly env: Env) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (SAFE_METHODS.has(request.method)) return true;

    const origin = request.headers.origin;
    if (origin === undefined || this.env.CORS_ORIGINS.includes(origin)) return true;
    throw new ForbiddenException("Origen no permitido.");
  }
}

/** Guard global: exige sesión válida salvo en rutas `@Public()`. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const cookies = request.cookies as Record<string, string | undefined> | undefined;
    const token = cookies?.[ACCESS_COOKIE];
    if (!token) throw new UnauthorizedException("Sesión requerida.");

    try {
      const payload = await this.jwt.verifyAsync<AccessTokenPayload>(token);
      const role = roleSchema.parse(payload.role);
      request.user = { id: payload.sub, role };
      return true;
    } catch {
      throw new UnauthorizedException("Sesión inválida o vencida.");
    }
  }
}

/** Guard global: comprueba el permiso declarado con `@RequirePermission()`. */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Permission | undefined>(REQUIRED_PERMISSION, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required) return true;

    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (user && can(user.role, required)) return true;
    throw new ForbiddenException("No tenés permiso para esta acción.");
  }
}
