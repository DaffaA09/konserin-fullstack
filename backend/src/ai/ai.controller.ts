import {
  Body,
  Controller,
  type ExecutionContext,
  HttpCode,
  Injectable,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { IsString, Matches, MaxLength } from 'class-validator';
import { JwtGuard, type VerifiedRequest } from '../auth/jwt.guard.js';
import { AiService } from './ai.service.js';

class ConcertAssistantDto {
  @IsString()
  @Matches(/\S/, { message: 'Deskripsi konser wajib diisi.' })
  @MaxLength(500, { message: 'Deskripsi konser maksimal 500 karakter.' })
  description: string;
}

@Injectable()
class GuestAiLimitGuard extends ThrottlerGuard {
  protected override shouldSkip(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<VerifiedRequest>();
    return Promise.resolve(request.guestScope === 0);
  }
}

@Controller('api/ai')
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Post('concert-assistant')
  @UseGuards(JwtGuard, GuestAiLimitGuard)
  @HttpCode(200)
  generate(@Body() body: ConcertAssistantDto) {
    return this.ai.generate(body.description.trim());
  }
}
