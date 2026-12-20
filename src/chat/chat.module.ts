import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Message, MessageSchema } from './message.schema.js';
import { ChatGateway } from './chat.gateway.js';
import { PushModule } from '../push/push.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Message.name, schema: MessageSchema }]),
    PushModule,
  ],
  providers: [ChatGateway],
})
export class ChatModule {}