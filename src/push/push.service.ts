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

  // Generic notification only: no sender, no content
  async notify(username: string) {
    try {
      const user = await this.users.findOne({ username }).lean();
      if (!user?.fcmToken) return;
      await getMessaging().send({
        token: user.fcmToken,
        notification: { title: 'Tuck', body: 'New message' },
        android: {
          priority: 'high',
          notification: { channelId: 'messages', tag: 'tuck-new' }, // same tag = one notification
        },
      });
    } catch (e: any) {
      console.warn('push failed:', e?.code ?? e);
      if (e?.code === 'messaging/registration-token-not-registered') {
        await this.users.updateOne({ username }, { $unset: { fcmToken: '' } });
      }
    }
  }
}