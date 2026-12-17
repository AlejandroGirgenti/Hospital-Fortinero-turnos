import { loadEnv } from "../config/env";
import { runMigrations } from "./migrations";

loadEnv(process.env);
runMigrations(process.env.DATABASE_URL ?? "")
  .then(() => console.warn("Migraciones aplicadas."))
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
