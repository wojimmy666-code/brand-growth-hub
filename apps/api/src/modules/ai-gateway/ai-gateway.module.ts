import { Module } from '@nestjs/common';
import { PromptsModule } from '../prompts/prompts.module';
import { AiGatewayController } from './ai-gateway.controller';
import { AiGatewayService } from './ai-gateway.service';
import { OpenAICompatibleAdapter } from './openai-compatible.adapter';

@Module({
  imports: [PromptsModule],
  controllers: [AiGatewayController],
  providers: [AiGatewayService, OpenAICompatibleAdapter],
  exports: [AiGatewayService]
})
export class AiGatewayModule {}
