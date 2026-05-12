import { Body, Controller, Post } from '@nestjs/common';
import type { AIRequest } from '@bgh/shared';
import { AiGatewayService } from './ai-gateway.service';

@Controller('ai')
export class AiGatewayController {
  constructor(private readonly aiGatewayService: AiGatewayService) {}

  @Post('generate')
  generate(@Body() request: AIRequest) {
    return this.aiGatewayService.generate(request);
  }
}
