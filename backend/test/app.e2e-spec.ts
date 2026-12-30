import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { vi } from 'vitest';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  const origin = 'https://konserin.example.org';
  beforeAll(async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('FRONTEND_URL', origin);
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({})
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  it('mengizinkan preflight untuk permintaan AI dari frontend', async () => {
    await request(app.getHttpServer())
      .options('/api/ai/concert-assistant')
      .set('Origin', origin)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization,content-type')
      .expect(204)
      .expect('Access-Control-Allow-Origin', origin)
      .expect('Access-Control-Allow-Headers', /Authorization/i)
      .expect('Access-Control-Allow-Methods', /POST/);
  });

  it.each(['http://localhost:5173', origin + '.invalid'])(
    'tidak memberi izin CORS produksi kepada %s',
    async (untrusted) => {
      const res = await request(app.getHttpServer())
        .get('/health')
        .set('Origin', untrusted)
        .expect(200);
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
    },
  );

  it.each(['/', '/health'])('menampilkan status layanan di %s', (path) => {
    return request(app.getHttpServer()).get(path).expect(200, {
      service: 'Konserin API',
      status: 'ok',
      concerts: '/concerts',
    });
  });

  it('menolak akses privat tanpa JWT valid', async () => {
    const api = request(app.getHttpServer());
    await api.post('/concerts').send({}).expect(401);
    await api.get('/concerts/mine').expect(401);
    await api
      .patch('/concerts/1')
      .set('Authorization', 'Bearer invalid')
      .expect(401);
    await api.delete('/concerts/1').expect(401);
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await app.close();
  });
});
