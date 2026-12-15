import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  HttpCode,
  Injectable,
  Module,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { IsEmail, IsString, Length, Matches, MaxLength } from 'class-validator';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { secret } from './jwt.guard.js';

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
      user = await this.db.user.findUnique({ where: { email } });
      if (!user || !(await bcrypt.compare(input.password, user.passwordHash)))
        throw new UnauthorizedException('Email atau kata sandi salah');
    }
    const expiresIn = 3600;
    return {
      accessToken: jwt.sign({ sub: String(user.id) }, secret(), {
        algorithm: 'HS256',
        expiresIn,
      }),
      name: user.name,
      expiresIn,
    };
  }
}
@Controller('auth')
class AuthController {
  constructor(private readonly auth: AuthService) {}
  @Post('register') register(@Body() data: RegisterDto) {
    return this.auth.authenticate(data, data.name);
  }
  @Post('login') @HttpCode(200) login(@Body() data: LoginDto) {
    return this.auth.authenticate(data);
  }
}
@Module({
  imports: [PrismaModule],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
