import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import jwt from 'jsonwebtoken';
import { PrismaService } from '../prisma/prisma.service.js';

export function secret() {
  const key = process.env.JWT_SECRET;
  if (!key || key.length < 32)
    throw new Error('JWT_SECRET minimal 32 karakter');
  return key;
}

export interface VerifiedRequest {
  headers: { authorization?: string };
  ownerId: number;
  guestScope: number;
}

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private readonly db: PrismaService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<VerifiedRequest>();
    const token = /^Bearer (\S+)$/i.exec(
      request.headers.authorization ?? '',
    )?.[1];
    if (!token) throw new UnauthorizedException();
    let claims;
    try {
      claims = jwt.verify(token, secret(), { algorithms: ['HS256'] });
      if (
        typeof claims === 'string' ||
        !claims.exp ||
        !Number.isSafeInteger(Number(claims.sub)) ||
        Number(claims.sub) < 1
      )
        throw new UnauthorizedException();
    } catch {
      throw new UnauthorizedException('Sesi tidak valid atau sudah berakhir');
    }
    const id = Number(claims.sub);
    const user = await this.db.user.findUnique({
      where: { id },
      select: { sessionVersion: true, guestExpiresAt: true },
    });
    // Tokens issued before session versioning belong to the original session.
    if (
      !user ||
      user.sessionVersion !== (claims.version ?? 0) ||
      (user.guestExpiresAt && user.guestExpiresAt <= new Date())
    )
      throw new UnauthorizedException(
        'Sesi sudah berakhir. Silakan login lagi.',
      );
    request.ownerId = id;
    request.guestScope = user.guestExpiresAt ? id : 0;
    return true;
  }
}

// Public reads may include the current guest's own demo concerts.
@Injectable()
export class ViewerGuard extends JwtGuard {
  override async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<VerifiedRequest>();
    if (request.headers.authorization) return super.canActivate(context);
    request.guestScope = 0;
    return true;
  }
}
