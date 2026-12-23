import {
  BadRequestException, Controller, Delete, Get, Header,
  NotFoundException, Put, Req, StreamableFile, UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtGuard } from '../keys/jwt.guard.js';
import { BackupService } from './backup.service.js';

const MAX_BACKUP = 10 * 1024 * 1024; // 10 MB

@Controller('backup')
@UseGuards(JwtGuard)
export class BackupController {
  constructor(private backups: BackupService) {}

  // The key that encrypts this account's Google Drive backup.
  // Only released to a session signed in with this phone number.
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Get('key')
  async key(@Req() req: any) {
    return { key: await this.backups.getKey(req.user.username) };
  }

  // Older server-stored backups, kept for now
  @Put()
  async upload(@Req() req: any) {
    const data = req.body;
    if (!Buffer.isBuffer(data) || data.length < 64 || data.length > MAX_BACKUP) {
      throw new BadRequestException('Invalid backup');
    }
    await this.backups.save(req.user.username, data);
    return { ok: true, size: data.length };
  }

  @Get('info')
  async info(@Req() req: any) {
    const b = await this.backups.find(req.user.username);
    return b
      ? { exists: true, size: b.size, updatedAt: (b as any).updatedAt }
      : { exists: false };
  }

  @Get()
  @Header('Content-Type', 'application/octet-stream')
  async download(@Req() req: any) {
    const b = await this.backups.find(req.user.username);
    if (!b) throw new NotFoundException('No backup');
    return new StreamableFile(b.data);
  }

  @Delete()
  async remove(@Req() req: any) {
    await this.backups.remove(req.user.username);
    return { ok: true };
  }
}