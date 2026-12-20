import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import express from 'express';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(express.json({ limit: '2mb' }));
  app.use(express.raw({ type: 'application/octet-stream', limit: '10mb' }));

  // Behind a host's proxy, set TRUST_PROXY=1 so rate limits see real client addresses
  if (process.env.TRUST_PROXY) {
    app.getHttpAdapter().getInstance().set('trust proxy', 1);
  }

  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}
bootstrap();