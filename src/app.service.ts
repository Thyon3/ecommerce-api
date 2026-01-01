import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello() {
    return {
      message: 'E-Commerce Backend API',
      version: '1.0.0',
      documentation: '/api/v1/docs',
    };
  }
}
