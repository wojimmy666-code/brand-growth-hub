import { Module } from '@nestjs/common';
import { AiGatewayModule } from '../ai-gateway/ai-gateway.module';
import { PrismaModule } from '../prisma/prisma.module';
import { AccountIntelligenceController } from './account-intelligence.controller';
import { ProjectAccountIntelligenceController } from './project-account-intelligence.controller';
import { AccountIntelligenceService } from './account-intelligence.service';

@Module({
  imports: [PrismaModule, AiGatewayModule],
  controllers: [ProjectAccountIntelligenceController, AccountIntelligenceController],
  providers: [AccountIntelligenceService],
  exports: [AccountIntelligenceService]
})
export class AccountIntelligenceModule {}
