import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { Backup } from './backup.schema.js';
import { BackupKey } from './backup-key.schema.js';

@Injectable()
export class BackupService {
  constructor(
    @InjectModel(Backup.name) private backups: Model<Backup>,
    @InjectModel(BackupKey.name) private keys: Model<BackupKey>,
  ) {}

  // ---- Older server-stored backups (no longer used by the app) ----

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

  // ---- Backup keys ----

  private master(): Buffer {
    const hex = process.env.BACKUP_KEY_SECRET ?? '';
    if (!/^[0-9a-f]{64}$/i.test(hex)) {
      throw new InternalServerErrorException('Backup key secret is not configured');
    }
    return Buffer.from(hex, 'hex');
  }

  private wrap(key: Buffer): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.master(), iv);
    const ciphertext = Buffer.concat([cipher.update(key), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString('base64');
  }

  private unwrap(wrapped: string): Buffer {
    const raw = Buffer.from(wrapped, 'base64');
    const decipher = createDecipheriv('aes-256-gcm', this.master(), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]);
  }

  // The account's backup key, created on first use
  async getKey(username: string): Promise<string> {
    const existing = await this.keys.findOne({ username });
    if (existing) return this.unwrap(existing.wrapped).toString('base64');

    const key = randomBytes(32);
    try {
      await this.keys.create({ username, wrapped: this.wrap(key) });
      return key.toString('base64');
    } catch {
      // two requests raced: use whichever was stored first
      const stored = await this.keys.findOne({ username });
      if (!stored) throw new InternalServerErrorException('Could not create a backup key');
      return this.unwrap(stored.wrapped).toString('base64');
    }
  }
}