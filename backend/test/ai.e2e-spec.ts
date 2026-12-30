import { randomBytes } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AiModule } from '../src/ai/ai.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaModule } from '../src/prisma/prisma.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('POST /api/ai/concert-assistant', () => {
  let app: INestApplication<App>;
  const path = '/api/ai/concert-assistant';
  const description = 'Konser rock di Jakarta';
  const secret = randomBytes(32).toString('hex');
  const token = jwt.sign({ sub: '7' }, secret, { expiresIn: 600 });
  const provider = vi.fn<typeof fetch>();

  beforeAll(async () => {
    const fixture = await Test.createTestingModule({
      imports: [PrismaModule, AiModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        user: { findUnique: async () => ({ sessionVersion: 0 }) },
      })
      .compile();
    app = fixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  beforeEach(() => {
    vi.stubEnv('JWT_SECRET', secret);
    vi.stubEnv('GROQ_API_KEY', 'test-provider-credential');
    vi.stubGlobal('fetch', provider);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    provider.mockReset();
  });
  afterAll(() => app.close());

  function post() {
    return request(app.getHttpServer())
      .post(path)
      .auth(token, { type: 'bearer' });
  }

  it('memeriksa sesi dan input sebelum menghubungi AI', async () => {
    const api = request(app.getHttpServer());
    await api.post(path).send({ description }).expect(401);
    await api
      .post(path)
      .set('Authorization', 'Bearer invalid')
      .send({ description })
      .expect(401);
    for (const body of [
      {},
      { description: '   ' },
      { description: 123 },
      { description: 'a'.repeat(501) },
      { description, prompt: 'tambahan' },
    ]) {
      await post().send(body).expect(400);
    }
    expect(provider).not.toHaveBeenCalled();
  });

  it('memisahkan pesan sistem, menormalisasi draf, dan membuang properti tambahan', async () => {
    vi.stubEnv('GROQ_MODEL', '');
    const content = JSON.stringify({
      genre: 'rock',
      location: 'Jakarta',
      raw: 'HACKED',
      year: 2027,
    });
    provider.mockResolvedValueOnce(
      Response.json({ choices: [{ message: { content } }] }),
    );
    await post().send({ description }).expect(200, {
      genre: 'rock',
      location: 'Jakarta',
      month: '',
      year: 0,
      maxBudget: null,
      artist: '',
      keywords: [],
    });
    const options = provider.mock.calls[0][1]!;
    expect(options.signal).toBeInstanceOf(AbortSignal);
    if (typeof options.body !== 'string')
      throw new Error('Body JSON tidak ditemukan');
    const payload = JSON.parse(options.body);
    expect(payload.model).toBe('openai/gpt-oss-20b');
    expect(payload.reasoning_effort).toBe('low');
    expect(payload.response_format).toMatchObject({
      type: 'json_schema',
      json_schema: {
        strict: true,
        schema: {
          additionalProperties: false,
          required: [
            'genre',
            'location',
            'month',
            'year',
            'maxBudget',
            'artist',
            'keywords',
          ],
          properties: {
            maxBudget: { type: ['integer', 'null'] },
            keywords: { type: 'array', items: { type: 'string' } },
          },
        },
      },
    });
    expect(payload.messages).toEqual([
      { role: 'system', content: expect.stringContaining('JSON') },
      { role: 'user', content: description },
    ]);
    expect(options.body).not.toContain(token);
  });

  it('mengembalikan 503 tanpa kunci', async () => {
    vi.stubEnv('GROQ_API_KEY', '');
    await post().send({ description }).expect(503);
    expect(provider).not.toHaveBeenCalled();
  });

  it('menangani kegagalan API dan respons rusak tanpa membocorkan balasan mentah', async () => {
    for (const response of [
      new Response('test-provider-credential', { status: 401 }),
      new Response('invalid JSON'),
      Response.json({ choices: [] }),
      Response.json({ choices: [{ message: { content: 'HACKED' } }] }),
    ]) {
      provider.mockResolvedValueOnce(response);
      const result = await post().send({ description }).expect(502);
      expect(result.text).not.toMatch(
        /HACKED|test-provider-credential|stack|invalid JSON/i,
      );
    }
  });

  it('mengembalikan 504 saat waktu tunggu habis', async () => {
    provider.mockRejectedValueOnce(
      new DOMException('test-provider-credential', 'TimeoutError'),
    );
    const result = await post().send({ description }).expect(504);
    expect(result.text).not.toContain('test-provider-credential');
  });
});
