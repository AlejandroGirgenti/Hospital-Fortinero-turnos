import { Module, type DynamicModule } from "@nestjs/common";
import type { Env } from "./env";

/** Token para inyectar la configuración ya validada: `@Inject(ENV) env: Env`. */
export const ENV = Symbol("ENV");

@Module({})
export class EnvModule {
  /** El entorno se recibe como argumento: nada lee `process.env` fuera de `main.ts`. */
  static forRoot(env: Env): DynamicModule {
    return {
      module: EnvModule,
      global: true,
      providers: [{ provide: ENV, useValue: env }],
      exports: [ENV],
    };
  }
}
