import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtGuard } from '../keys/jwt.guard.js';
import { PushModule } from '../push/push.module.js';
import { Message, MessageSchema } from './message.schema.js';
import { ChatGateway } from './chat.gateway.js';
import { MessagesController } from './messages.controller.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Message.name, schema: MessageSchema }]),
    PushModule,
  ],
  controllers: [MessagesController],
  providers: [ChatGateway, JwtGuard],
})
export class ChatModule {}