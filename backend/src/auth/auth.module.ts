import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Header,
  HttpCode,
  Injectable,
  Module,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { randomBytes, randomUUID } from 'node:crypto';
import { IsEmail, IsString, Length, Matches, MaxLength } from 'class-validator';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Prisma, type User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { secret } from './jwt.guard.js';
import { MailModule } from '@nestjs/mail';
import { ThrottlerGuard } from '@nestjs/throttler';
import { RequestLimitsModule } from '../request-limits.js';
import { resetMailOptions } from './reset-mail.js';
import { PasswordResetController } from './password-reset.controller.js';
import { PasswordResetService } from './password-reset.service.js';

class LoginDto {
  @IsEmail() @MaxLength(254) email: string;
  @IsString() @Length(8, 72) @Matches(/\S/) password: string;
}
class RegisterDto extends LoginDto {
  @IsString() @Length(2, 80) @Matches(/\S/) name: string;
}
@Injectable()
export class AuthService {
  constructor(private readonly db: PrismaService) {}
  async authenticate(input: LoginDto, name?: string) {
    const email = input.email.toLowerCase();
    if (bcrypt.truncates(input.password))
      throw new BadRequestException('Kata sandi maksimal 72 byte');
    let user;
    if (name !== undefined) {
      try {
        user = await this.db.user.create({
          data: {
            email,
            name: name.trim(),
            passwordHash: await bcrypt.hash(input.password, 12),
          },
        });
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002'
        )
          throw new ConflictException('Email sudah terdaftar');
        throw error;
      }
    } else {
      user = await this.db.user.findUnique({
        where: { email, guestExpiresAt: null },
      });
      if (!user || !(await bcrypt.compare(input.password, user.passwordHash)))
        throw new UnauthorizedException('Email atau kata sandi salah');
    }
    return this.issueSession(user);
  }

  async guest() {
    const now = Date.now();
    const expired = { guestExpiresAt: { lte: new Date(now) } };
    const passwordHash = await bcrypt.hash(
      randomBytes(32).toString('base64url'),
      12,
    );
    // Remove only expired demo data. The owner FK otherwise sets ownerId to null.
    const [, , user] = await this.db.$transaction([
      this.db.concert.deleteMany({
        where: { guestScope: { gt: 0 }, owner: { is: expired } },
      }),
      this.db.user.deleteMany({ where: expired }),
      this.db.user.create({
        data: {
          name: 'Tamu',
          email: 'tamu-' + randomUUID() + '@guest.konserin.invalid',
          passwordHash,
          guestExpiresAt: new Date(now + 24 * 60 * 60 * 1000),
        },
      }),
    ]);
    return this.issueSession(user);
  }

  private issueSession(user: User) {
    const expiresIn = user.guestExpiresAt
      ? Math.floor((user.guestExpiresAt.getTime() - Date.now()) / 1000)
      : 3600;
    return {
      accessToken: jwt.sign(
        { sub: String(user.id), version: user.sessionVersion },
        secret(),
        {
          algorithm: 'HS256',
          expiresIn,
        },
      ),
      name: user.name,
      ...(user.guestExpiresAt && { isGuest: true }),
      expiresIn,
    };
  }
}
@Controller('auth')
class AuthController {
  constructor(private readonly auth: AuthService) {}
  @Post('guest')
  @Header('Cache-Control', 'no-store')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  guest() {
    return this.auth.guest();
  }

  @Post('register') register(@Body() data: RegisterDto) {
    return this.auth.authenticate(data, data.name);
  }
  @Post('login') @HttpCode(200) login(@Body() data: LoginDto) {
    return this.auth.authenticate(data);
  }
}
@Module({
  imports: [
    PrismaModule,
    MailModule.forRootAsync({ isGlobal: false, useFactory: resetMailOptions }),
    RequestLimitsModule,
  ],
  controllers: [AuthController, PasswordResetController],
  providers: [AuthService, PasswordResetService],
})
export class AuthModule {}
