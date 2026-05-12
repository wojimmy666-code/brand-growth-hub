import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { AccountResolverConnector } from './account-resolver.connector';
import { BrowserObservationConnector } from './browser-observation.connector';
import { DataConnectorController } from './data-connector.controller';
import { DataConnectorRegistry } from './data-connector.registry';
import { DataConnectorService } from './data-connector.service';
import { ManualInputConnector } from './manual-input.connector';

@Module({
  imports: [PrismaModule],
  controllers: [DataConnectorController],
  providers: [
    AccountResolverConnector,
    BrowserObservationConnector,
    DataConnectorRegistry,
    DataConnectorService,
    ManualInputConnector
  ],
  exports: [AccountResolverConnector, DataConnectorService, DataConnectorRegistry, ManualInputConnector]
})
export class DataConnectorModule {}
