import { ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Test, TestingModule } from '@nestjs/testing';
import { ConcertsService } from './concerts.service.js';

describe('ConcertsService', () => {
  let service: ConcertsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ConcertsService,
        {
          provide: PrismaService,
          useValue: { concert: { findUnique: async () => ({ ownerId: 7 }) } },
        },
      ],
    }).compile();

    service = module.get<ConcertsService>(ConcertsService);
  });

  it('menolak perubahan dari akun lain', async () => {
    await expect(
      service.update(1, { name: 'Perubahan' }, 8),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.remove(1, 8)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
