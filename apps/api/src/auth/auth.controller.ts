import { Body, Controller, Get, HttpCode, Inject, Post, Req, Res } from "@nestjs/common";
import { ApiOkResponse, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import {
  loginSchema,
  type AuthResponse,
  type LoginRequest,
  type SessionUser,
} from "@fortinero/schemas";
import type { Request, Response } from "express";
import type { Env } from "../config/env";
import { ENV } from "../config/env.module";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { LOGIN_RATE_LIMIT, REFRESH_COOKIE } from "./auth.constants";
import { CurrentUser, Public } from "./auth.decorators";
import type { AuthUser } from "./auth.types";
import { AuthService, type IssuedSession } from "./auth.service";
import { clearAuthCookies, setAuthCookies } from "./cookies";

@ApiTags("autenticación")
@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  private get secureCookies(): boolean {
    return this.env.NODE_ENV === "production";
  }

  private respond(response: Response, session: IssuedSession): AuthResponse {
    setAuthCookies(response, session, this.secureCookies);
    // Los tokens van solo en cookies HttpOnly; el cuerpo trae únicamente los datos de la persona.
    return { user: session.user };
  }

  @Public()
  @Post("login")
  @HttpCode(200)
  @Throttle({ default: LOGIN_RATE_LIMIT })
  @ApiOkResponse({ description: "Inicia sesión y entrega las cookies de sesión." })
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthResponse> {
    return this.respond(response, await this.auth.login(body.email, body.password, body.app));
  }

  @Public()
  @Post("refresh")
  @HttpCode(200)
  @ApiOkResponse({ description: "Renueva la sesión y rota el token de renovación." })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthResponse> {
    const cookies = request.cookies as Record<string, string | undefined> | undefined;
    try {
      return this.respond(response, await this.auth.refresh(cookies?.[REFRESH_COOKIE]));
    } catch (error) {
      clearAuthCookies(response, this.secureCookies);
      throw error;
    }
  }

  @Public()
  @Post("logout")
  @HttpCode(204)
  @ApiOkResponse({ description: "Cierra la sesión. Es idempotente." })
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const cookies = request.cookies as Record<string, string | undefined> | undefined;
    await this.auth.logout(cookies?.[REFRESH_COOKIE]);
    clearAuthCookies(response, this.secureCookies);
  }

  @Get("me")
  @ApiOkResponse({ description: "Datos de la persona con sesión iniciada." })
  async me(@CurrentUser() user: AuthUser): Promise<{ user: SessionUser }> {
    return { user: await this.auth.me(user.id) };
  }
}
