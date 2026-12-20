import { Body, Controller, Get, Param, Post, Put, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtGuard } from './jwt.guard.js';
import { KeysService } from './keys.service.js';
import type { UploadBundle } from './keys.service.js';

@Controller('keys')
@UseGuards(JwtGuard)
export class KeysController {
  constructor(private keys: KeysService) {}

  // You can only upload keys for yourself: the username comes from your JWT
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Put()
  upload(@Req() req: any, @Body() body: UploadBundle) {
    return this.keys.upload(req.user.username, body);
  }

  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Get('me/count')
  count(@Req() req: any) {
    return this.keys.counts(req.user.username);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('replenish')
  replenish(@Req() req: any, @Body() body: any) {
    return this.keys.replenish(req.user.username, body);
  }

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Get(':username')
  fetch(@Param('username') username: string) {
    return this.keys.fetch(username);
  }
}