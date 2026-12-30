import { homedir } from 'node:os';
import { join } from 'node:path';
import { Logger } from '@nestjs/common';
import { frontendUrl } from '../frontend-url.js';
import {
  FileMailTransport,
  InMemoryMailTransport,
  SmtpTransport,
  type MailModuleOptions,
} from '@nestjs/mail';

export function resetMailOptions(): MailModuleOptions {
  const { SMTP_URL, MAIL_FROM, MAIL_MODE, NODE_ENV } = process.env;
  if (MAIL_MODE === 'file' && NODE_ENV !== 'production') {
    return {
      from: 'Konserin <noreply@konserin.test>',
      transport: new FileMailTransport({
        directory: join(
          process.env.LOCALAPPDATA || homedir(),
          'Konserin',
          'mail',
        ),
        log: false,
      }),
    };
  }
  if (SMTP_URL && MAIL_FROM && MAIL_MODE !== 'file') {
    try {
      return {
        from: MAIL_FROM,
        transport: new SmtpTransport({
          url: SMTP_URL,
          timeouts: {
            connect: '8s',
            greeting: '8s',
            command: '10s',
            data: '15s',
          },
        }),
      };
    } catch {
      Logger.warn(
        'Konfigurasi SMTP tidak valid. Pemulihan kata sandi dinonaktifkan.',
        'AuthModule',
      );
    }
  }
  // Keep other authentication routes available without a configured sender.
  return { transport: new InMemoryMailTransport() };
}

export function resetPage() {
  const url = frontendUrl();
  if (!url) return null;
  url.hash = 'reset-password';
  return url;
}
