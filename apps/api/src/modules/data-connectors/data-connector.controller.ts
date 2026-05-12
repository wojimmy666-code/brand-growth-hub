import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CreateDataAcquisitionJobDto } from './dto/create-data-acquisition-job.dto';
import { RecordCompetitorObservationDto } from './dto/record-competitor-observation.dto';
import { RecordDataEvidenceDto } from './dto/record-data-evidence.dto';
import { DataConnectorService } from './data-connector.service';

@Controller('projects/:projectId')
export class DataConnectorController {
  constructor(private readonly dataConnectorService: DataConnectorService) {}

  @Post('data-acquisition-jobs')
  createAcquisitionJob(@Param('projectId') projectId: string, @Body() dto: CreateDataAcquisitionJobDto) {
    return this.dataConnectorService.createAcquisitionJob(projectId, dto);
  }

  @Get('data-acquisition-jobs')
  listAcquisitionJobs(@Param('projectId') projectId: string) {
    return this.dataConnectorService.listAcquisitionJobs(projectId);
  }

  @Post('data-evidence')
  createEvidence(@Param('projectId') projectId: string, @Body() dto: RecordDataEvidenceDto) {
    return this.dataConnectorService.recordEvidence(projectId, dto);
  }

  @Get('data-evidence')
  listEvidence(@Param('projectId') projectId: string) {
    return this.dataConnectorService.listEvidence(projectId);
  }

  @Post('competitor-observations')
  createCompetitorObservation(@Param('projectId') projectId: string, @Body() dto: RecordCompetitorObservationDto) {
    return this.dataConnectorService.recordCompetitorObservation(projectId, dto);
  }

  @Get('competitor-observations')
  listCompetitorObservations(@Param('projectId') projectId: string) {
    return this.dataConnectorService.listCompetitorObservations(projectId);
  }
}
