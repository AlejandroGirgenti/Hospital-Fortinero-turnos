import type { Role } from "@fortinero/schemas";
import type { Request } from "express";

export interface AuthUser {
  id: string;
  role: Role;
}

export interface AccessTokenPayload {
  sub: string;
  role: Role;
}

export type AuthenticatedRequest = Request & { user?: AuthUser };
