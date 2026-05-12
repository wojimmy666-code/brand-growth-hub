import { Module } from '@nestjs/common';
import { AiGatewayModule } from '../ai-gateway/ai-gateway.module';
import { PrismaModule } from '../prisma/prisma.module';
import { ContentTasksController } from './content-tasks.controller';
import { ContentTasksService } from './content-tasks.service';

@Module({
  imports: [PrismaModule, AiGatewayModule],
  controllers: [ContentTasksController],
  providers: [ContentTasksService],
  exports: [ContentTasksService]
})
export class ContentTasksModule {}
