import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { getMessaging } from 'firebase-admin/messaging';
import { User } from '../users/user.schema.js';
import { ensureFirebase } from '../firebase.js';

@Injectable()
export class PushService {
  constructor(@InjectModel(User.name) private users: Model<User>) {
    ensureFirebase();
  }

  async register(username: string, token: string) {
    // A device token belongs to one account at a time
    await this.users.updateMany(
      { fcmToken: token, username: { $ne: username } },
      { $unset: { fcmToken: '' } },
    );
    await this.users.updateOne({ username }, { fcmToken: token });
  }

  async unregister(username: string) {
    await this.users.updateOne({ username }, { $unset: { fcmToken: '' } });
  }

  // Wakes the phone. When the encrypted message is small enough it rides along, so the phone can
  // decrypt and save it before the user taps. Firebase sees the sender's number and ciphertext only.
  async notify(username: string, m?: { id: string; from: string; body: string }) {
    try {
      const user = await this.users.findOne({ username }).lean();
      if (!user?.fcmToken) return;

      const data: Record<string, string> = { wake: '1' };
      if (m && Buffer.byteLength(m.body) <= 2800) {
        data.id = m.id;
        data.from = m.from;
        data.body = m.body;
      }

      await getMessaging().send({
        token: user.fcmToken,
        data, // data-only: the app builds the notification itself
        android: { priority: 'high' },
      });
    } catch (e: any) {
      console.warn('push failed:', e?.code ?? e);
      if (e?.code === 'messaging/registration-token-not-registered') {
        await this.users.updateOne({ username }, { $unset: { fcmToken: '' } });
      }
    }
  }
}