import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { CalendarItemsController } from './calendar-items.controller';
import { CalendarItemsService } from './calendar-items.service';

@Module({
  imports: [PrismaModule],
  controllers: [CalendarItemsController],
  providers: [CalendarItemsService],
  exports: [CalendarItemsService]
})
export class CalendarItemsModule {}
