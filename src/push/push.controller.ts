import { BadRequestException, Body, Controller, Delete, Put, Req, UseGuards } from '@nestjs/common';
import { JwtGuard } from '../keys/jwt.guard.js';
import { PushService } from './push.service.js';

@Controller('push')
@UseGuards(JwtGuard)
export class PushController {
  constructor(private push: PushService) {}

  @Put()
  async register(@Req() req: any, @Body() b: { token: string }) {
    if (typeof b?.token !== 'string' || b.token.length < 20 || b.token.length > 4096) {
      throw new BadRequestException('Invalid token');
    }
    await this.push.register(req.user.username, b.token);
    return { ok: true };
  }

  @Delete()
  async unregister(@Req() req: any) {
    await this.push.unregister(req.user.username);
    return { ok: true };
  }
}