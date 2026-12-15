import { JwtGuard, type VerifiedRequest } from '../auth/jwt.guard.js';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { Req, Query, UseGuards } from '@nestjs/common';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ConcertsService } from './concerts.service.js';
import { CreateConcertDto } from './dto/create-concert.dto.js';
import { UpdateConcertDto } from './dto/update-concert.dto.js';

class SearchDto {
  @IsOptional() @IsString() @MaxLength(120) search?: string;
}
@Controller('concerts')
export class ConcertsController {
  constructor(private readonly concertsService: ConcertsService) {}

  @UseGuards(JwtGuard)
  @Post()
  create(
    @Req() req: VerifiedRequest,
    @Body() createConcertDto: CreateConcertDto,
  ) {
    return this.concertsService.create(createConcertDto, req.ownerId);
  }

  @Get()
  findAll(@Query() query: SearchDto) {
    return this.concertsService.findAll(query.search?.trim());
  }
  @UseGuards(JwtGuard)
  @Get('mine')
  mine(@Req() req: VerifiedRequest) {
    return this.concertsService.findAll(undefined, req.ownerId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.concertsService.findOne(id);
  }

  @UseGuards(JwtGuard)
  @Patch(':id')
  update(
    @Req() req: VerifiedRequest,
    @Param('id', ParseIntPipe) id: number,
    @Body() updateConcertDto: UpdateConcertDto,
  ) {
    return this.concertsService.update(id, updateConcertDto, req.ownerId);
  }

  @UseGuards(JwtGuard)
  @Delete(':id')
  remove(@Req() req: VerifiedRequest, @Param('id', ParseIntPipe) id: number) {
    return this.concertsService.remove(id, req.ownerId);
  }
}
