import { createHash, randomBytes } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { InMemoryMailTransport, MailTransport } from '@nestjs/mail';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AuthModule } from '../src/auth/auth.module.js';
import { ConcertsModule } from '../src/concerts/concerts.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Pemulihan kata sandi', () => {
  const email = 'penguji@example.com';
  const forgot = '/auth/forgot-password';
  const reset = '/auth/reset-password';
  const mailbox = new InMemoryMailTransport();
  const user = { updateMany: vi.fn(), findUnique: vi.fn() };
  let app: INestApplication<App>;

  beforeEach(async () => {
    vi.stubEnv('JWT_SECRET', randomBytes(32).toString('hex'));
    vi.stubEnv('FRONTEND_URL', 'https://konserin.test');
    vi.stubEnv('MAIL_MODE', 'file');
    const fixture = await Test.createTestingModule({
      imports: [AuthModule, ConcertsModule],
    })
      .overrideProvider(PrismaService)
      .useValue({ user })
      .overrideProvider(MailTransport)
      .useValue(mailbox)
      .compile();
    app = fixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    mailbox.clear();
    vi.unstubAllEnvs();
    vi.resetAllMocks();
  });

  it('mengirim tautan hanya ke email akun, tanpa membocorkan token atau keberadaan akun', async () => {
    const api = request(app.getHttpServer());
    user.updateMany
      .mockResolvedValueOnce({ count: 0 })
      .mockResolvedValueOnce({ count: 1 });
    const unknown = await api
      .post(forgot)
      .send({ email: 'lain@example.com' })
      .expect(200);
    mailbox.assertNotSent();
    const known = await api
      .post(forgot)
      .set('Host', 'other.test')
      .send({ email: email.toUpperCase() })
      .expect(200);
    expect(known.body).toEqual(unknown.body);
    const link = mailbox.assertSent({ to: email }).link();
    expect(link.origin).toBe('https://konserin.test');
    expect(link.hash).toMatch(/^#reset-password\?token=[\w-]{43}$/);
    const token = link.hash.split('=')[1];
    expect(known.text).not.toContain(token);
    const { where, data } = user.updateMany.mock.calls[1][0];
    expect(where.email).toBe(email);
    expect(data.resetTokenHash).toBe(
      createHash('sha256').update(token).digest('hex'),
    );
    expect(data.resetExpiresAt.getTime() - Date.now()).toBeGreaterThan(
      14 * 60000,
    );
    expect(data.resetExpiresAt.getTime() - Date.now()).toBeLessThanOrEqual(
      15 * 60000,
    );
  });

  it('menolak input salah serta token kedaluwarsa atau sudah dipakai', async () => {
    const api = request(app.getHttpServer());
    const token = randomBytes(32).toString('base64url');
    const password = 'ContohPassword';
    await api.post(forgot).send({ email: 'salah' }).expect(400);
    await api.post(reset).send({ token: 'invalid', password }).expect(400);
    await api.post(reset).send({ token, password: 'pendek' }).expect(400);
    await api
      .post(reset)
      .send({ token, password: 'é'.repeat(37) })
      .expect(400);
    user.findUnique
      .mockResolvedValueOnce({ email, resetExpiresAt: new Date(0) })
      .mockResolvedValueOnce(null);
    await api.post(reset).send({ token, password }).expect(400);
    await api.post(reset).send({ token, password }).expect(400);
    expect(user.updateMany).not.toHaveBeenCalled();
    mailbox.assertNotSent();
  });

  it('mengganti hash, menghabiskan token dan menolak JWT lama', async () => {
    const api = request(app.getHttpServer());
    const password = 'ContohBaru123';
    const token = randomBytes(32).toString('base64url');
    user.findUnique
      .mockResolvedValueOnce({
        id: 17,
        name: 'Penguji',
        passwordHash: await bcrypt.hash('ContohLama123', 4),
        sessionVersion: 2,
      })
      .mockResolvedValueOnce({
        email,
        resetExpiresAt: new Date(Date.now() + 60000),
      })
      .mockResolvedValueOnce({ sessionVersion: 3 });
    user.updateMany.mockResolvedValueOnce({ count: 1 });
    const session = await api
      .post('/auth/login')
      .send({ email, password: 'ContohLama123' })
      .expect(200);
    const result = await api.post(reset).send({ token, password }).expect(200);
    expect(result.body).not.toHaveProperty('accessToken');
    const { where, data } = user.updateMany.mock.calls[0][0];
    expect(where.resetTokenHash).toBe(
      createHash('sha256').update(token).digest('hex'),
    );
    expect(where.resetExpiresAt.gt).toBeInstanceOf(Date);
    expect(await bcrypt.compare(password, data.passwordHash)).toBe(true);
    expect(data).toMatchObject({
      resetTokenHash: null,
      resetExpiresAt: null,
      sessionVersion: { increment: 1 },
    });
    expect(mailbox.assertSent({ to: email }).text).not.toContain(password);
    await api
      .get('/concerts/mine')
      .auth(session.body.accessToken, { type: 'bearer' })
      .expect(401);
  });

  it('membatasi permintaan per alamat IP', async () => {
    const api = request(app.getHttpServer());
    user.updateMany.mockResolvedValue({ count: 0 });
    for (let i = 0; i < 5; i++)
      await api.post(forgot).send({ email }).expect(200);
    await api.post(forgot).send({ email }).expect(429);
    expect(user.updateMany).toHaveBeenCalledTimes(5);
  });

  it('menolak URL frontend yang tidak aman sebelum membuat token', async () => {
    vi.stubEnv('FRONTEND_URL', 'http://konserin.test');
    await request(app.getHttpServer()).post(forgot).send({ email }).expect(503);
    expect(user.updateMany).not.toHaveBeenCalled();
    mailbox.assertNotSent();
  });
});
