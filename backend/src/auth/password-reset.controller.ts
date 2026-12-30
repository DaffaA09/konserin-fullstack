import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { IsEmail, IsString, Length, Matches, MaxLength } from 'class-validator';
import { PasswordResetService } from './password-reset.service.js';

class ForgotPasswordDto {
  @IsEmail({}, { message: 'Masukkan alamat email yang valid.' })
  @MaxLength(254, { message: 'Email maksimal 254 karakter.' })
  email: string;
}

class ResetPasswordDto {
  @IsString()
  @Matches(/^[a-zA-Z0-9_-]{43}$/, { message: 'Tautan tidak valid.' })
  token: string;

  @IsString()
  @Length(8, 72, { message: 'Kata sandi harus berisi 8 sampai 72 karakter.' })
  @Matches(/\S/, { message: 'Kata sandi tidak boleh kosong.' })
  password: string;
}

@Controller('auth')
@UseGuards(ThrottlerGuard)
export class PasswordResetController {
  constructor(private readonly recovery: PasswordResetService) {}

  @Post('forgot-password')
  @HttpCode(200)
  forgot(@Body() data: ForgotPasswordDto) {
    return this.recovery.requestLink(data.email.toLowerCase());
  }

  @Post('reset-password')
  @HttpCode(200)
  reset(@Body() data: ResetPasswordDto) {
    return this.recovery.reset(data.token, data.password);
  }
}
