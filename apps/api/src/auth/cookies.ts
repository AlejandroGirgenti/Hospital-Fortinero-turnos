import type { Response } from "express";
import {
  ACCESS_COOKIE,
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_COOKIE,
  REFRESH_COOKIE_PATH,
} from "./auth.constants";

/** Los tokens viajan solo en cookies `HttpOnly`: el JavaScript de la página nunca los ve. */
export function setAuthCookies(
  response: Response,
  tokens: { accessToken: string; refreshToken: string; refreshMaxAgeMs: number },
  secure: boolean,
): void {
  response.cookie(ACCESS_COOKIE, tokens.accessToken, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: ACCESS_TOKEN_TTL_SECONDS * 1000,
  });
  response.cookie(REFRESH_COOKIE, tokens.refreshToken, {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: REFRESH_COOKIE_PATH,
    maxAge: tokens.refreshMaxAgeMs,
  });
}

export function clearAuthCookies(response: Response, secure: boolean): void {
  response.clearCookie(ACCESS_COOKIE, { httpOnly: true, secure, sameSite: "lax", path: "/" });
  response.clearCookie(REFRESH_COOKIE, {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: REFRESH_COOKIE_PATH,
  });
}
