import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtGuard } from '../keys/jwt.guard.js';
import { User, UserSchema } from '../users/user.schema.js';
import { KeyBundle, KeyBundleSchema } from '../keys/key-bundle.schema.js';
import { Backup, BackupSchema } from '../backup/backup.schema.js';
import { Message, MessageSchema } from '../chat/message.schema.js';
import { AccountController } from './account.controller.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: KeyBundle.name, schema: KeyBundleSchema },
      { name: Backup.name, schema: BackupSchema },
      { name: Message.name, schema: MessageSchema },
    ]),
  ],
  controllers: [AccountController],
  providers: [JwtGuard],
})
export class AccountModule {}