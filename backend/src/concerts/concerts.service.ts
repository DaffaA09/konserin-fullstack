import {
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
  }): Concert {
    return {
      id: record.id,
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
    ignoreId?: number,
  ) {
    const duplicate = await this.prisma.concert.findFirst({
      where: {
        name: { equals: name.trim(), mode: 'insensitive' },
        date,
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

  async create(createConcertDto: CreateConcertDto): Promise<Concert> {
    await this.ensureNoDuplicate(createConcertDto.name, createConcertDto.date);
    try {
      const concert = await this.prisma.concert.create({
        data: createConcertDto,
      });
      return this.toConcert(concert);
    } catch (error) {
      return this.handlePrismaError(error);
    }
  }

  async findAll(): Promise<Concert[]> {
    const concerts = await this.prisma.concert.findMany({
      orderBy: [{ date: 'asc' }, { id: 'asc' }],
    });
    return concerts.map((concert) => this.toConcert(concert));
  }

  async findOne(id: number): Promise<Concert> {
    const concert = await this.prisma.concert.findUnique({ where: { id } });
    if (!concert) {
      throw new NotFoundException(`Konser dengan ID ${id} tidak ditemukan`);
    }
    return this.toConcert(concert);
  }

  async update(
    id: number,
    updateConcertDto: UpdateConcertDto,
  ): Promise<Concert> {
    const current = await this.prisma.concert.findUnique({ where: { id } });
    if (!current) {
      throw new NotFoundException(`Konser dengan ID ${id} tidak ditemukan`);
    }

    const nextName = updateConcertDto.name ?? current.name;
    const nextDate = updateConcertDto.date ?? current.date;
    await this.ensureNoDuplicate(nextName, nextDate, id);

    try {
      const concert = await this.prisma.concert.update({
        where: { id },
        data: updateConcertDto,
      });
      return this.toConcert(concert);
    } catch (error) {
      return this.handlePrismaError(error);
    }
  }

  async remove(id: number): Promise<{ message: string; data: Concert }> {
    try {
      const concert = await this.prisma.concert.delete({ where: { id } });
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
