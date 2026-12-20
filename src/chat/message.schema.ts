import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class Message {
  @Prop({ required: true, index: true }) to: string;
  @Prop({ required: true }) from: string;
  @Prop({ required: true }) body: string; // ciphertext, the server can't read it
  @Prop() cid?: string; // the sender's own id for this message, used for delivery ticks
}
export const MessageSchema = SchemaFactory.createForClass(Message);

// Anything still undelivered after 30 days is deleted automatically
MessageSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });