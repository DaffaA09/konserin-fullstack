import { Module } from '@nestjs/common';
import { RequestLimitsModule } from '../request-limits.js';
import { AiController } from './ai.controller.js';
import { AiService } from './ai.service.js';

@Module({
  imports: [RequestLimitsModule],
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule {}
