import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class KeyBundle {
  @Prop({ required: true, unique: true })
  username: string; // phone number

  @Prop({ required: true })
  registrationId: number;

  @Prop({ required: true })
  identityKey: string; // base64 public key

  @Prop({ type: Object, required: true })
  signedPreKey: { id: number; publicKey: string; signature: string };

  @Prop({ type: Object, required: true })
  kyberLastResort: { id: number; publicKey: string; signature: string };

  @Prop({ type: [Object], default: [] })
  preKeys: { id: number; publicKey: string }[];

  @Prop({ type: [Object], default: [] })
  kyberPreKeys: { id: number; publicKey: string; signature: string }[];
}
export const KeyBundleSchema = SchemaFactory.createForClass(KeyBundle);