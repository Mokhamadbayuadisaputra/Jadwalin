import 'dotenv/config';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../generated/prisma/client';
import { resolveDatabaseUrl } from './server/database-url';

// Prisma 7 memerlukan driver adapter. Adapter MariaDB juga mendukung MySQL.
// URL bisa berasal dari DB_* atau DATABASE_URL (lihat src/lib/server/database-url.ts).
const adapter = new PrismaMariaDb(resolveDatabaseUrl());

export const prisma = new PrismaClient({ adapter });
