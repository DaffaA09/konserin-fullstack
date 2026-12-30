import { existsSync } from 'node:fs';
import { secret } from './auth/jwt.guard.js';
import { configureApp } from './configure-app.js';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Express } from 'express';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  if (process.env.NODE_ENV !== 'production' && existsSync('.env'))
    process.loadEnvFile('.env');
  secret();
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    instrument: ObserveInstrument,
  });

  const hosted = process.env.VERCEL === '1';
  if (hosted) app.set('trust proxy', 1);
  configureApp(app);

  if (hosted) {
    await app.init();
  } else {
    const port = process.env.PORT ?? 3000;
    await app.listen(port);
    console.log(`Backend Konserin berjalan di port ${port}`);
  }
  return app.getHttpAdapter().getInstance() as Express;
}

export default await bootstrap();
