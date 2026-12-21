import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import {
  HOUSEKEEPING_QUEUE,
  HousekeepingProcessor,
} from './housekeeping.processor.js';

@Module({
  imports: [BullModule.registerQueue({ name: HOUSEKEEPING_QUEUE })],
  providers: [HousekeepingProcessor],
})
export class HousekeepingModule {}
