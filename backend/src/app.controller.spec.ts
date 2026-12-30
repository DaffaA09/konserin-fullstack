import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('menampilkan status dan alamat katalog publik', () => {
      expect(appController.status()).toEqual({
        service: 'Konserin API',
        status: 'ok',
        concerts: '/concerts',
      });
    });
  });
});
