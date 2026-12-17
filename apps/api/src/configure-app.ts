import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import cookieParser from "cookie-parser";
import type { Express } from "express";
import helmet from "helmet";
import type { Env } from "./config/env";

export const API_PREFIX = "api/v1";

/** Configuración común de la aplicación: la usan `main.ts` y las pruebas. */
export function configureApp(
  app: INestApplication,
  env: Pick<Env, "NODE_ENV" | "CORS_ORIGINS" | "TRUST_PROXY">,
): void {
  if (env.TRUST_PROXY > 0) {
    (app.getHttpAdapter().getInstance() as Express).set("trust proxy", env.TRUST_PROXY);
  }
  app.use(helmet());
  app.use(cookieParser());
  app.enableCors({ origin: env.CORS_ORIGINS, credentials: true });
  // `/health` queda fuera del prefijo para que lo consulten balanceadores y orquestadores.
  app.setGlobalPrefix(API_PREFIX, { exclude: ["health"] });
  app.enableShutdownHooks();

  if (env.NODE_ENV !== "production") {
    const config = new DocumentBuilder()
      .setTitle("API del Hospital Fortinero")
      .setDescription("Turnos, agendas y usuarios.")
      .setVersion("0.1.0")
      .build();
    SwaggerModule.setup("docs", app, SwaggerModule.createDocument(app, config));
  }
}
