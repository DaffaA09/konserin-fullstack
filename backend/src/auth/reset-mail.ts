import { homedir } from 'node:os';
import { join } from 'node:path';
import { Logger } from '@nestjs/common';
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
  const local = process.env.NODE_ENV !== 'production';
  const origin =
    process.env.FRONTEND_URL || (local ? 'http://localhost:5173' : '');
  if (!URL.canParse(origin)) return null;
  const url = new URL(origin);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (
    url.username ||
    url.password ||
    (url.protocol !== 'https:' &&
      !(local && loopback && url.protocol === 'http:'))
  )
    return null;
  url.search = '';
  url.hash = 'reset-password';
  return url;
}
