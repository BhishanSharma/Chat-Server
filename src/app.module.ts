import { Controller, Get, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { SkipThrottle, ThrottlerModule } from '@nestjs/throttler';
import { UsersModule } from './users/users.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ChatModule } from './chat/chat.module.js';
import { KeysModule } from './keys/keys.module.js';
import { PushModule } from './push/push.module.js';
import { HttpThrottlerGuard } from './http-throttler.guard.js';
import { BackupModule } from './backup/backup.module.js';
import { AccountModule } from './account/account.module.js';

@SkipThrottle()
@Controller()
class HealthController {
  @Get('health')
  health() {
    return { ok: true };
  }
}

@Module({
  imports: [
    MongooseModule.forRoot(process.env.MONGO_URI as string),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 60 }]), // default: 60 requests a minute per IP
    UsersModule,
    AuthModule,
    ChatModule,
    KeysModule,
    PushModule,
    BackupModule,
    AccountModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: HttpThrottlerGuard }],
})
export class AppModule {}