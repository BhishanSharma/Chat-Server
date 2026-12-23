import { Controller, Delete, Req, UseGuards } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { getAuth } from 'firebase-admin/auth';
import { ensureFirebase } from '../firebase.js';
import { JwtGuard } from '../keys/jwt.guard.js';
import { User } from '../users/user.schema.js';
import { KeyBundle } from '../keys/key-bundle.schema.js';
import { Backup } from '../backup/backup.schema.js';
import { Message } from '../chat/message.schema.js';
import { BackupKey } from '../backup/backup-key.schema.js';

@Controller('account')
@UseGuards(JwtGuard)
export class AccountController {
  constructor(
    @InjectModel(User.name) private users: Model<User>,
    @InjectModel(KeyBundle.name) private bundles: Model<KeyBundle>,
    @InjectModel(Backup.name) private backups: Model<Backup>,
    @InjectModel(Message.name) private messages: Model<Message>,
    @InjectModel(BackupKey.name) private backupKeys: Model<BackupKey>,
  ) {
    ensureFirebase();
  }

  // Deletes everything the server holds about this number
  @Delete()
  async remove(@Req() req: any) {
    const username: string = req.user.username;
    await Promise.all([
      this.users.deleteOne({ username }),
      this.bundles.deleteOne({ username }),
      this.backups.deleteOne({ username }),
      this.messages.deleteMany({ $or: [{ to: username }, { from: username }] }),
      this.backupKeys.deleteOne({ username }),
    ]);
    try {
      const fb = await getAuth().getUserByPhoneNumber(username);
      await getAuth().deleteUser(fb.uid);
    } catch {
      // the Firebase user may already be gone
    }
    return { ok: true };
  }
}