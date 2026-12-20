import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class Backup {
  @Prop({ required: true, unique: true })
  username: string;

  // Encrypted on the phone. The server can't read it.
  @Prop({ type: Buffer, required: true })
  data: Buffer;

  @Prop({ required: true })
  size: number;
}
export const BackupSchema = SchemaFactory.createForClass(Backup);