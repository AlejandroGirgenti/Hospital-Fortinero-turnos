import { hashPassword } from "../auth/password-hasher";
import type { Database } from "./database.module";
import { patients, practitionerSchedules, practitioners, specialties, users } from "./schema";

export const DEFAULT_SEED_PASSWORD = "Fortinero-dev-2026!";

/** Datos 100 % ficticios (correos @example.com y documentos inventados). Solo para desarrollo. */
export async function seed(db: Database, password: string = DEFAULT_SEED_PASSWORD): Promise<void> {
  const passwordHash = await hashPassword(password);

  await db
    .insert(specialties)
    .values([{ name: "Cardiología" }, { name: "Clínica médica" }, { name: "Pediatría" }])
    .onConflictDoNothing();
  const specialtyIds = new Map(
    (await db.select().from(specialties)).map((row) => [row.name, row.id]),
  );

  await db
    .insert(users)
    .values([
      { email: "admin@example.com", fullName: "Valeria Núñez", role: "admin", passwordHash },
      {
        email: "recepcion@example.com",
        fullName: "Gonzalo Paz",
        role: "receptionist",
        passwordHash,
      },
      {
        email: "lucia.ferreyra@example.com",
        fullName: "Dra. Lucía Ferreyra",
        role: "practitioner",
        passwordHash,
      },
      {
        email: "mateo.quiroga@example.com",
        fullName: "Dr. Mateo Quiroga",
        role: "practitioner",
        passwordHash,
      },
      {
        email: "sofia.benitez@example.com",
        fullName: "Dra. Sofía Benítez",
        role: "practitioner",
        passwordHash,
      },
      { email: "paciente@example.com", fullName: "Camila Rosales", role: "patient", passwordHash },
    ])
    .onConflictDoNothing();
  const userIds = new Map((await db.select().from(users)).map((row) => [row.email, row.id]));

  const staff = [
    ["lucia.ferreyra@example.com", "Cardiología", "MP-900001", [1, 3, 5]],
    ["mateo.quiroga@example.com", "Clínica médica", "MP-900002", [1, 2, 3, 4, 5]],
    ["sofia.benitez@example.com", "Pediatría", "MP-900003", [2, 4]],
  ] as const;

  await db
    .insert(practitioners)
    .values(
      staff.map(([email, specialty, licenseNumber]) => ({
        userId: userIds.get(email)!,
        specialtyId: specialtyIds.get(specialty)!,
        licenseNumber,
      })),
    )
    .onConflictDoNothing();
  const practitionerIds = new Map(
    (await db.select().from(practitioners)).map((row) => [row.userId, row.id]),
  );

  // Las agendas se insertan solo la primera vez, para que el seed se pueda repetir.
  const existingSchedules = await db.select().from(practitionerSchedules).limit(1);
  if (existingSchedules.length === 0) {
    await db.insert(practitionerSchedules).values(
      staff.flatMap(([email, , , weekdays]) =>
        weekdays.map((weekday) => ({
          practitionerId: practitionerIds.get(userIds.get(email)!)!,
          weekday,
          startTime: "09:00",
          endTime: "13:00",
          slotMinutes: 30,
        })),
      ),
    );
  }

  await db
    .insert(patients)
    .values([
      {
        userId: userIds.get("paciente@example.com")!,
        fullName: "Camila Rosales",
        documentNumber: "30000001",
        birthDate: "1990-04-12",
        phone: "+54 11 5555-0001",
      },
      {
        fullName: "Tomás Villalba",
        documentNumber: "30000002",
        birthDate: "1985-11-03",
        phone: "+54 11 5555-0002",
      },
    ])
    .onConflictDoNothing();
}
