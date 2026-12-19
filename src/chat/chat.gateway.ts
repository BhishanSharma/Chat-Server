import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Message } from './message.schema.js';

@WebSocketGateway({ cors: true })
export class ChatGateway implements OnGatewayConnection {
  @WebSocketServer() server: Server;

  constructor(
    private jwt: JwtService,
    @InjectModel(Message.name) private messages: Model<Message>,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.token;
      const payload = this.jwt.verify(token);
      client.data.username = payload.username;
      client.join(payload.username); // one room per user

      // flush anything queued while they were offline
      const pending = await this.messages
        .find({ to: payload.username, delivered: false })
        .sort({ createdAt: 1 });

      for (const m of pending) {
        client
          .timeout(5000)
          .emit(
            'message',
            { id: m._id, from: m.from, body: m.body },
            async (err: Error | null) => {
              if (!err)
                await this.messages.updateOne(
                  { _id: m._id },
                  { delivered: true },
                );
            },
          );
      }
      await this.messages.updateMany(
        { to: payload.username, delivered: false },
        { delivered: true },
      );
    } catch {
      client.disconnect();
    }
  }

  @SubscribeMessage('send')
  async onSend(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { to: string; body: string },
  ) {
    const from = client.data.username;
    const online = (await this.server.in(data.to).fetchSockets()).length > 0;

    if (online) {
      this.server.to(data.to).emit('message', { from, body: data.body });
    } else {
      await this.messages.create({ from, to: data.to, body: data.body });
    }
    return { ok: true };
  }
}
