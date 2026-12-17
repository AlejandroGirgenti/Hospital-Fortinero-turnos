import { Inject, Injectable, Module } from "@nestjs/common";
import { DB, type Database } from "../database/database.module";
import { auditLog } from "../database/schema";

export interface AuditEntry {
  actorUserId?: string | null;
  action: string;
  entity?: string;
  entityId?: string;
  /** Nunca incluir contraseñas, tokens ni datos clínicos. */
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  constructor(@Inject(DB) private readonly db: Database) {}

  async record(entry: AuditEntry): Promise<void> {
    await this.db.insert(auditLog).values({
      actorUserId: entry.actorUserId ?? null,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId,
      metadata: entry.metadata,
    });
  }
}

@Module({ providers: [AuditService], exports: [AuditService] })
export class AuditModule {}
