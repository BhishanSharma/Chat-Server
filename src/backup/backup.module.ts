import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtGuard } from '../keys/jwt.guard.js';
import { Backup, BackupSchema } from './backup.schema.js';
import { BackupController } from './backup.controller.js';
import { BackupService } from './backup.service.js';

@Module({
  imports: [MongooseModule.forFeature([{ name: Backup.name, schema: BackupSchema }])],
  controllers: [BackupController],
  providers: [BackupService, JwtGuard],
})
export class BackupModule {}