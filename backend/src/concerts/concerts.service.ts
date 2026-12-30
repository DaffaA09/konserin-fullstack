import {
  ForbiddenException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CreateConcertDto } from './dto/create-concert.dto.js';
import { UpdateConcertDto } from './dto/update-concert.dto.js';
import { Concert } from './entities/concert.entity.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ConcertsService {
  constructor(private readonly prisma: PrismaService) {}

  private toConcert(record: {
    id: number;
    name: string;
    artist: string;
    category: string;
    date: string;
    time: string | null;
    location: string;
    ticketPrice: number;
    preSale: string | null;
    generalSale: string | null;
    status: string;
    description: string | null;
    venue: string | null;
    posterUrl: string | null;
    ticketUrl: string | null;
  }): Concert {
    return {
      id: record.id,
      venue: record.venue ?? undefined,
      posterUrl: record.posterUrl ?? undefined,
      ticketUrl: record.ticketUrl ?? undefined,
      name: record.name,
      artist: record.artist,
      category: record.category,
      date: record.date,
      location: record.location,
      ticketPrice: record.ticketPrice,
      status: record.status,
      ...(record.time !== null && { time: record.time }),
      ...(record.preSale !== null && { preSale: record.preSale }),
      ...(record.generalSale !== null && { generalSale: record.generalSale }),
      ...(record.description !== null && { description: record.description }),
    };
  }

  private async ensureNoDuplicate(
    name: string,
    date: string,
    guestScope: number,
    ignoreId?: number,
  ) {
    const duplicate = await this.prisma.concert.findFirst({
      where: {
        name: { equals: name.trim(), mode: 'insensitive' },
        date,
        guestScope,
        ...(ignoreId !== undefined && { id: { not: ignoreId } }),
      },
      select: { id: true },
    });

    if (duplicate) {
      throw new ConflictException(
        `Konser "${name}" pada tanggal ${date} sudah terdaftar`,
      );
    }
  }

  private handlePrismaError(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException(
        'Konser dengan nama dan tanggal tersebut sudah terdaftar',
      );
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      throw new NotFoundException('Konser tidak ditemukan');
    }
    throw error;
  }

  async create(
    createConcertDto: CreateConcertDto,
    ownerId: number,
    guestScope = 0,
  ): Promise<Concert> {
    await this.ensureNoDuplicate(
      createConcertDto.name,
      createConcertDto.date,
      guestScope,
    );
    try {
      const concert = await this.prisma.concert.create({
        data: Object.assign({}, createConcertDto, { ownerId, guestScope }),
      });
      return this.toConcert(concert);
    } catch (error) {
      return this.handlePrismaError(error);
    }
  }

  async findAll(
    search?: string,
    ownerId?: number,
    guestScope = 0,
  ): Promise<Concert[]> {
    const concerts = await this.prisma.concert.findMany({
      where: {
        ownerId,
        guestScope: guestScope ? { in: [0, guestScope] } : 0,
        ...(search && {
          OR: ['name', 'artist', 'location', 'venue', 'description'].map(
            (field) => ({
              [field]: {
                contains: search.replace(/[\\%_]/g, '\\$&'),
                mode: 'insensitive',
              },
            }),
          ),
        }),
      },
      orderBy: [{ date: 'asc' }, { id: 'asc' }],
    });
    return concerts.map((concert) => this.toConcert(concert));
  }

  async findOne(id: number, guestScope = 0): Promise<Concert> {
    const concert = await this.prisma.concert.findUnique({
      where: { id, guestScope: guestScope ? { in: [0, guestScope] } : 0 },
    });
    if (!concert) {
      throw new NotFoundException(`Konser dengan ID ${id} tidak ditemukan`);
    }
    return this.toConcert(concert);
  }

  async update(
    id: number,
    updateConcertDto: UpdateConcertDto,
    ownerId: number,
  ): Promise<Concert> {
    const current = await this.prisma.concert.findUnique({ where: { id } });
    if (!current) {
      throw new NotFoundException(`Konser dengan ID ${id} tidak ditemukan`);
    }

    if (current.ownerId !== ownerId)
      throw new ForbiddenException('Konser ini bukan milikmu');
    const nextName = updateConcertDto.name ?? current.name;
    const nextDate = updateConcertDto.date ?? current.date;
    await this.ensureNoDuplicate(nextName, nextDate, current.guestScope, id);

    try {
      const concert = await this.prisma.concert.update({
        where: { id, ownerId },
        data: updateConcertDto,
      });
      return this.toConcert(concert);
    } catch (error) {
      return this.handlePrismaError(error);
    }
  }

  async remove(
    id: number,
    ownerId: number,
  ): Promise<{ message: string; data: Concert }> {
    try {
      const current = await this.prisma.concert.findUnique({ where: { id } });
      if (current && current.ownerId !== ownerId)
        throw new ForbiddenException('Konser ini bukan milikmu');
      const concert = await this.prisma.concert.delete({
        where: { id, ownerId },
      });
      const data = this.toConcert(concert);
      return {
        message: `Konser "${data.name}" berhasil dihapus`,
        data,
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(`Konser dengan ID ${id} tidak ditemukan`);
      }
      throw error;
    }
  }
}
