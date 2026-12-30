import { createHash, randomBytes } from 'node:crypto';
import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  MAIL_MODULE_OPTIONS,
  Mailer,
  type MailModuleOptions,
} from '@nestjs/mail';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import { resetPage } from './reset-mail.js';

const lifetime = 15 * 60_000;
const cooldown = 60_000;
const expired = 'Tautan tidak valid atau sudah kedaluwarsa. Minta tautan baru.';

function digest(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    private readonly db: PrismaService,
    private readonly mailer: Mailer,
    @Inject(MAIL_MODULE_OPTIONS) private readonly mail: MailModuleOptions,
  ) {}

  async requestLink(email: string) {
    const url = resetPage();
    if (!this.mail.from || !url) {
      throw new ServiceUnavailableException(
        'Layanan pemulihan kata sandi belum tersedia.',
      );
    }
    const token = randomBytes(32).toString('base64url');
    const resetTokenHash = digest(token);
    const now = Date.now();
    // Only one request can replace the token during each cooldown period.
    const { count } = await this.db.user.updateMany({
      where: {
        email,
        guestExpiresAt: null,
        OR: [
          { resetExpiresAt: null },
          { resetExpiresAt: { lte: new Date(now + lifetime - cooldown) } },
        ],
      },
      data: { resetTokenHash, resetExpiresAt: new Date(now + lifetime) },
    });
    if (count) {
      url.hash += '?token=' + token;
      // Do not expose delivery time or provider errors to the requester.
      void this.mailer
        .send({
          to: email,
          subject: 'Atur ulang kata sandi Konserin',
          text: [
            'Buka tautan berikut untuk mengganti kata sandi Konserin.',
            url.href,
            'Tautan ini hanya bisa dipakai sekali dan berlaku selama 15 menit.',
            'Jika kamu tidak meminta perubahan ini, abaikan email ini.',
          ].join('\n\n'),
        })
        .catch(async () => {
          this.logger.warn(
            'Email pemulihan gagal dikirim. Periksa konfigurasi email.',
          );
          await this.db.user
            .updateMany({
              where: { resetTokenHash },
              data: { resetTokenHash: null, resetExpiresAt: null },
            })
            .catch(() =>
              this.logger.error('Gagal membatalkan tautan pemulihan.'),
            );
        });
    }
    return { message: 'Jika email terdaftar, tautan pemulihan akan dikirim.' };
  }

  async reset(token: string, password: string) {
    if (bcrypt.truncates(password))
      throw new BadRequestException('Kata sandi maksimal 72 byte.');
    const resetTokenHash = digest(token);
    const user = await this.db.user.findUnique({
      where: { resetTokenHash },
      select: { email: true, resetExpiresAt: true },
    });
    if (!user?.resetExpiresAt || user.resetExpiresAt <= new Date())
      throw new BadRequestException(expired);

    const passwordHash = await bcrypt.hash(password, 12);
    // Recheck expiry and consume the token atomically, even for parallel requests.
    const { count } = await this.db.user.updateMany({
      where: { resetTokenHash, resetExpiresAt: { gt: new Date() } },
      data: {
        passwordHash,
        resetTokenHash: null,
        resetExpiresAt: null,
        sessionVersion: { increment: 1 },
      },
    });
    if (!count) throw new BadRequestException(expired);
    void this.mailer
      .send({
        to: user.email,
        subject: 'Kata sandi Konserin telah diganti',
        text: 'Kata sandi akunmu telah diganti dan semua sesi lama sudah berakhir. Jika kamu tidak melakukannya, segera pulihkan akun melalui halaman login Konserin.',
      })
      .catch(() =>
        this.logger.warn(
          'Email konfirmasi perubahan kata sandi gagal dikirim.',
        ),
      );
    return { message: 'Kata sandi berhasil diubah. Silakan login kembali.' };
  }
}
