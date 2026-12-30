import { type INestApplication, ValidationPipe } from '@nestjs/common';
import type { RequestHandler } from 'express';
import helmet from 'helmet';
import { frontendUrl } from './frontend-url.js';

// Vercel and NodeNext resolve different Helmet default export declarations.
type HelmetFactory = () => RequestHandler;
function securityHeaders(factory: HelmetFactory | { default: HelmetFactory }) {
  return typeof factory === 'function' ? factory() : factory.default();
}

export function configureApp(app: INestApplication) {
  app.use(securityHeaders(helmet));
  const frontend = frontendUrl();
  if (!frontend) throw new Error('FRONTEND_URL belum diatur atau tidak valid.');
  const origins: (string | RegExp)[] = [frontend.origin];
  if (process.env.NODE_ENV !== 'production')
    origins.push(/^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/);
  app.enableCors({
    origin: origins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}
