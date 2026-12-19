import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('firebase')
  firebase(@Body() b: { idToken: string }) {
    return this.auth.loginWithFirebase(b.idToken);
  }
}