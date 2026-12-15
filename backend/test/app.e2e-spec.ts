import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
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

  afterEach(async () => {
    await app.close();
  });
});
