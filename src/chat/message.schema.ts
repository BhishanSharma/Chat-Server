import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class Message {
  @Prop({ required: true, index: true }) to: string;
  @Prop({ required: true }) from: string;
  @Prop({ required: true }) body: string; // opaque for now, ciphertext later
  @Prop({ default: false }) delivered: boolean;
}
export const MessageSchema = SchemaFactory.createForClass(Message);