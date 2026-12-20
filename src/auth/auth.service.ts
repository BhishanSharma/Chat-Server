import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import type { Model } from 'mongoose';
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { User } from '../users/user.schema.js';
import { ensureFirebase } from '../firebase.js';

initializeApp({ credential: applicationDefault() });
ensureFirebase();

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private users: Model<User>,
    private jwt: JwtService,
  ) {}

  async loginWithFirebase(idToken: string) {
    let phone: string | undefined;
    try {
      phone = (await getAuth().verifyIdToken(idToken)).phone_number;
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
    if (!phone) throw new UnauthorizedException('No phone number on token');

    let user = await this.users.findOne({ username: phone });
    if (!user) user = await this.users.create({ username: phone });
    return this.token(user);
  }

  private token(user: any) {
    return { accessToken: this.jwt.sign({ sub: user._id, username: user.username }) };
  }
}