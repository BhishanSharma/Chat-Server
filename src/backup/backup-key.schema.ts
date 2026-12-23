import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class BackupKey {
  @Prop({ required: true, unique: true })
  username: string;

  // The account's backup key, encrypted with BACKUP_KEY_SECRET (iv + tag + ciphertext, base64)
  @Prop({ required: true })
  wrapped: string;
}
export const BackupKeySchema = SchemaFactory.createForClass(BackupKey);