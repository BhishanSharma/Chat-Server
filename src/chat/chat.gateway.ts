import {
  WebSocketGateway, WebSocketServer, SubscribeMessage,
  OnGatewayConnection, ConnectedSocket, MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { Message } from './message.schema.js';
import { PushService } from '../push/push.service.js';

const PHONE = /^\+\d{6,15}$/;
const MAX_BODY = 20_000;        // characters of ciphertext envelope
const MAX_QUEUE = 1_000;        // undelivered messages kept per recipient
const BURST = 30;               // messages per sender
const BURST_WINDOW_MS = 10_000; // ...within this window

@WebSocketGateway({ cors: true })
export class ChatGateway implements OnGatewayConnection {
  @WebSocketServer() server: Server;

  constructor(
    private jwt: JwtService,
    @InjectModel(Message.name) private messages: Model<Message>,
    private push: PushService,
  ) {}

  // Tell the sender that their message reached the recipient's phone
  notifyDelivered(sender: string, cid?: string | null) {
    if (cid) this.server.to(sender).emit('delivered', { cid });
  }

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.token;
      const payload = this.jwt.verify(token);
      client.data.username = payload.username;
      client.join(payload.username); // one room per user

      // Flush what was queued while they were offline, oldest first.
      // A message is deleted only once the phone acknowledges it.
      const pending = await this.messages.find({ to: payload.username }).sort({ createdAt: 1 });
      for (const m of pending) {
        client
          .timeout(5000)
          .emit('message', { id: String(m._id), from: m.from, body: m.body }, async (err: Error | null) => {
            if (!err) {
              await this.messages.deleteOne({ _id: m._id });
              this.notifyDelivered(m.from, m.cid);
            }
          });
      }
    } catch {
      client.disconnect();
    }
  }

  @SubscribeMessage('send')
  async onSend(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { to: string; body: string; cid?: string },
  ) {
    const from = client.data.username;
    const to = data?.to;
    const body = data?.body;
    const cid = typeof data?.cid === 'string' && data.cid.length <= 64 ? data.cid : undefined;

    if (typeof to !== 'string' || !PHONE.test(to)) return { ok: false, error: 'invalid_recipient' };
    if (typeof body !== 'string' || body.length === 0 || body.length > MAX_BODY) {
      return { ok: false, error: 'invalid_body' };
    }

    // Per-connection rate limit
    const now = Date.now();
    const recent: number[] = (client.data.sent ?? []).filter((t: number) => now - t < BURST_WINDOW_MS);
    if (recent.length >= BURST) return { ok: false, error: 'rate_limited' };
    recent.push(now);
    client.data.sent = recent;

    // Don't let one recipient's offline queue grow without limit
    if ((await this.messages.countDocuments({ to })) >= MAX_QUEUE) {
      return { ok: false, error: 'recipient_queue_full' };
    }

    // Store first; it's removed once the recipient's phone acknowledges it
    const msg = await this.messages.create({ from, to, body, cid });
    const id = String(msg._id);

    // Nobody connected at all: wake the phone straight away, with the message attached
    const online = (await this.server.in(to).fetchSockets()).length > 0;
    if (!online) {
      void this.push.notify(to, { id, from, body });
      return { ok: true };
    }

    // Connected, but the connection may be dead: wait briefly for the phone's reply
    this.server
      .to(to)
      .timeout(2000)
      .emit('message', { id, from, body }, async (_err: Error | null, responses: unknown[]) => {
        if (responses.length > 0) {
          await this.messages.deleteOne({ _id: msg._id });
          this.notifyDelivered(from, cid);
        } else {
          void this.push.notify(to, { id, from, body });
        }
      });
    return { ok: true };
  }
}