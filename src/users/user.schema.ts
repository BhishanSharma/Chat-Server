import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class User {
  // The user's phone number in E.164 format, e.g. +919876543210
  @Prop({ required: true, unique: true })
  username: string;

  // Reserved for E2EE later: the user's public key (base64)
  @Prop()
  publicKey?: string;

  // Firebase Cloud Messaging token of the user's current device
  @Prop()
  fcmToken?: string;
}
export const UserSchema = SchemaFactory.createForClass(User);