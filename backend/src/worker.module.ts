import { Module } from '@nestjs/common';
import { CoreModule } from './core.module.js';
import { HousekeepingModule } from './housekeeping/housekeeping.module.js';
import { QueueModule } from './queue/queue.module.js';

@Module({
  imports: [CoreModule, QueueModule, HousekeepingModule],
})
export class WorkerModule {}
