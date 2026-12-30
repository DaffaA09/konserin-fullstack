import { randomBytes } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AiModule } from '../src/ai/ai.module.js';
import { AiService } from '../src/ai/ai.service.js';
import { AuthModule } from '../src/auth/auth.module.js';
import { ConcertsModule } from '../src/concerts/concerts.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Sesi tamu', () => {
  const user = { create: vi.fn(), findUnique: vi.fn(), deleteMany: vi.fn() };
  const concert = {
    create: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    deleteMany: vi.fn(),
  };
  let app: INestApplication<App>;

  beforeAll(async () => {
    vi.stubEnv('JWT_SECRET', randomBytes(32).toString('hex'));
    const fixture = await Test.createTestingModule({
      imports: [AuthModule, ConcertsModule, AiModule],
    })
      .overrideProvider(AiService)
      .useValue({ generate: async () => ({ genre: 'Rock' }) })
      .overrideProvider(PrismaService)
      .useValue({
        user,
        concert,
        $transaction: (queries: Promise<unknown>[]) => Promise.all(queries),
      })
      .compile();
    app = fixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    vi.unstubAllEnvs();
  });

  it('membuat identitas berbeda di server dan membatasi data demo ke pemilik', async () => {
    const api = request(app.getHttpServer());
    const guests = new Map<
      number,
      { guestExpiresAt: Date; sessionVersion: number }
    >();
    user.create.mockImplementation(({ data }) => {
      const id = guests.size + 1;
      const guest = { ...data, id, sessionVersion: 0 };
      guests.set(id, guest);
      return guest;
    });
    user.findUnique.mockImplementation(({ where }) => guests.get(where.id));
    const a = await api.post('/auth/guest').send({ ownerId: 77 }).expect(200);
    const b = await api.post('/auth/guest').expect(200);
    expect(a.body).toEqual({
      name: 'Tamu',
      isGuest: true,
      accessToken: expect.any(String),
      expiresIn: expect.any(Number),
    });
    expect(a.body.expiresIn).toBeLessThanOrEqual(86400);
    expect(a.body.expiresIn).toBeGreaterThan(86000);
    expect(a.body.accessToken).not.toBe(b.body.accessToken);
    const first = user.create.mock.calls[0][0].data;
    const second = user.create.mock.calls[1][0].data;
    expect(first.email).not.toBe(second.email);
    expect(first.passwordHash).toMatch(/^\$2[aby]\$12\$/);
    expect(first.passwordHash).not.toBe(second.passwordHash);
    expect(user.deleteMany).toHaveBeenCalledWith({
      where: { guestExpiresAt: { lte: expect.any(Date) } },
    });
    const event = {
      name: 'Konser uji',
      artist: 'Band',
      category: 'Lokal',
      location: 'Solo',
      date: '2027-01-01',
      ticketPrice: 100000,
      status: 'Tersedia',
    };
    concert.create.mockImplementation(({ data }) => ({ ...data, id: 99 }));
    const authA = 'Bearer ' + a.body.accessToken;
    const authB = 'Bearer ' + b.body.accessToken;
    const ask = (token: string) =>
      api
        .post('/api/ai/concert-assistant')
        .set('Authorization', token)
        .send({ description: 'Musik rock' });
    for (let i = 0; i < 5; i++) await ask(authA).expect(200);
    await ask(authB).expect(429);
    await api
      .post('/concerts')
      .set('Authorization', authA)
      .send({ ...event, guestScope: 0 })
      .expect(400);
    const created = await api
      .post('/concerts')
      .set('Authorization', authA)
      .send(event)
      .expect(201);
    expect(created.body).not.toHaveProperty('guestScope');
    expect(concert.create).toHaveBeenCalledWith({
      data: { ...event, ownerId: 1, guestScope: 1 },
    });
    concert.findMany.mockResolvedValue([]);
    await api.get('/concerts').expect(200);
    expect(concert.findMany.mock.lastCall?.[0].where.guestScope).toBe(0);
    await api.get('/concerts').set('Authorization', authB).expect(200);
    expect(concert.findMany.mock.lastCall?.[0].where.guestScope).toEqual({
      in: [0, 2],
    });
    await api.get('/concerts/99').set('Authorization', authB).expect(404);
    expect(concert.findUnique.mock.lastCall?.[0].where.guestScope).toEqual({
      in: [0, 2],
    });
    concert.findUnique.mockResolvedValue({ ownerId: 1 });
    await api.delete('/concerts/99').set('Authorization', authB).expect(403);
    guests.get(1)!.guestExpiresAt = new Date(0);
    await api.get('/concerts/mine').set('Authorization', authA).expect(401);
  }, 15000);
});
