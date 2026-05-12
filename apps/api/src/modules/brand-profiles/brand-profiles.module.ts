import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { BrandProfilesController } from './brand-profiles.controller';
import { BrandProfilesService } from './brand-profiles.service';

@Module({
  imports: [PrismaModule],
  controllers: [BrandProfilesController],
  providers: [BrandProfilesService]
})
export class BrandProfilesModule {}
