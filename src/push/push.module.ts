import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { JwtGuard } from '../keys/jwt.guard.js';
import { PushController } from './push.controller.js';
import { PushService } from './push.service.js';

@Module({
  imports: [UsersModule],
  controllers: [PushController],
  providers: [PushService, JwtGuard],
  exports: [PushService],
})
export class PushModule {}