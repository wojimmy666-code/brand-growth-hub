import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { ApiExceptionFilter } from './common/filters/api-exception.filter';
import { ApiResponseInterceptor } from './common/interceptors/api-response.interceptor';
import { AiGatewayModule } from './modules/ai-gateway/ai-gateway.module';
import { AccountIntelligenceModule } from './modules/account-intelligence/account-intelligence.module';
import { AuthModule } from './modules/auth/auth.module';
import { CalendarItemsModule } from './modules/calendar-items/calendar-items.module';
import { BrandProfilesModule } from './modules/brand-profiles/brand-profiles.module';
import { ContentTasksModule } from './modules/content-tasks/content-tasks.module';
import { HealthModule } from './modules/health/health.module';
import { PrismaModule } from './modules/prisma/prisma.module';
import { PromptsModule } from './modules/prompts/prompts.module';
import { ProjectsModule } from './modules/projects/projects.module';
import { SocialAccountsModule } from './modules/social-accounts/social-accounts.module';
import { StorageModule } from './modules/storage/storage.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    HealthModule,
    BrandProfilesModule,
    AccountIntelligenceModule,
    CalendarItemsModule,
    ContentTasksModule,
    PromptsModule,
    ProjectsModule,
    SocialAccountsModule,
    AiGatewayModule,
    StorageModule
  ],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: ApiResponseInterceptor
    },
    {
      provide: APP_FILTER,
      useClass: ApiExceptionFilter
    }
  ]
})
export class AppModule {}
