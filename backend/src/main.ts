import { existsSync } from 'node:fs';
import { secret } from './auth/jwt.guard.js';
import { configureApp } from './configure-app.js';
import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  if (existsSync('.env')) process.loadEnvFile('.env');
  secret();
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  configureApp(app);

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`Backend NestJS berjalan di http://localhost:${port}`);
}
await bootstrap();
