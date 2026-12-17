import { Global, Inject, Module, type OnModuleDestroy } from "@nestjs/common";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { ENV } from "../config/env.module";
import type { Env } from "../config/env";
import * as schema from "./schema";

export const DB_POOL = Symbol("DB_POOL");
export const DB = Symbol("DB");

export type Database = NodePgDatabase<typeof schema>;

class DatabaseLifecycle implements OnModuleDestroy {
  constructor(@Inject(DB_POOL) private readonly pool: Pool) {}

  /** Cierra las conexiones al apagar la aplicación. */
  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }
}

@Global()
@Module({
  providers: [
    {
      provide: DB_POOL,
      inject: [ENV],
      // El pool se conecta de forma perezosa: no abre conexiones hasta la primera consulta.
      useFactory: (env: Env) => new Pool({ connectionString: env.DATABASE_URL, max: 10 }),
    },
    { provide: DB, inject: [DB_POOL], useFactory: (pool: Pool) => drizzle(pool, { schema }) },
    DatabaseLifecycle,
  ],
  exports: [DB],
})
export class DatabaseModule {}
