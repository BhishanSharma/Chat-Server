import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { KeyBundle, KeyBundleSchema } from './key-bundle.schema.js';
import { KeysController } from './keys.controller.js';
import { KeysService } from './keys.service.js';
import { JwtGuard } from './jwt.guard.js';

@Module({
  imports: [MongooseModule.forFeature([{ name: KeyBundle.name, schema: KeyBundleSchema }])],
  controllers: [KeysController],
  providers: [KeysService, JwtGuard],
})
export class KeysModule {}