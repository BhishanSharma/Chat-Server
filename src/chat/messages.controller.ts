import { BadRequestException, Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { JwtGuard } from '../keys/jwt.guard.js';
import { Message } from './message.schema.js';
import { ChatGateway } from './chat.gateway.js';

@Controller('messages')
@UseGuards(JwtGuard)
export class MessagesController {
  constructor(
    @InjectModel(Message.name) private messages: Model<Message>,
    private gateway: ChatGateway,
  ) {}

  @Post('ack')
  async ack(@Req() req: any, @Body() b: { id: string }) {
    if (typeof b?.id !== 'string' || !/^[a-f0-9]{24}$/.test(b.id)) {
      throw new BadRequestException('Invalid id');
    }
    const m = await this.messages.findOneAndDelete({ _id: b.id, to: req.user.username });
    if (m) this.gateway.notifyDelivered(m.from, m.cid);
    return { ok: true };
  }
}