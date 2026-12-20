import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { Backup } from './backup.schema.js';

@Injectable()
export class BackupService {
  constructor(@InjectModel(Backup.name) private backups: Model<Backup>) {}

  save(username: string, data: Buffer) {
    return this.backups.findOneAndUpdate(
      { username },
      { username, data, size: data.length },
      { upsert: true },
    );
  }

  find(username: string) {
    return this.backups.findOne({ username });
  }

  remove(username: string) {
    return this.backups.deleteOne({ username });
  }
}