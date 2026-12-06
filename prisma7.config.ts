// Konfigurasi CLI Prisma 7 (dipakai untuk migrate, generate, dan studio).
import 'dotenv/config';
import { defineConfig } from 'prisma/config';
import { resolveDatabaseUrl } from './src/lib/server/database-url';

export default defineConfig({
	schema: 'prisma/schema.prisma',
	migrations: {
		path: 'prisma/migrations',
		seed: 'tsx prisma/seed.ts'
	},
	datasource: {
		url: resolveDatabaseUrl()
	}
});
