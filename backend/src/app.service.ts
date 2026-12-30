import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  status() {
    return { service: 'Konserin API', status: 'ok', concerts: '/concerts' };
  }
}
