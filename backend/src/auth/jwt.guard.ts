import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import jwt from 'jsonwebtoken';

export function secret() {
  const key = process.env.JWT_SECRET;
  if (!key || key.length < 32)
    throw new Error('JWT_SECRET minimal 32 karakter');
  return key;
}

export interface VerifiedRequest {
  headers: { authorization?: string };
  ownerId: number;
}

@Injectable()
export class JwtGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<VerifiedRequest>();
    const token = /^Bearer (\S+)$/i.exec(
      request.headers.authorization ?? '',
    )?.[1];
    if (!token) throw new UnauthorizedException();
    try {
      const claims = jwt.verify(token, secret(), { algorithms: ['HS256'] });
      if (
        typeof claims === 'string' ||
        !claims.exp ||
        !Number.isSafeInteger(Number(claims.sub)) ||
        Number(claims.sub) < 1
      )
        throw new UnauthorizedException();
      request.ownerId = Number(claims.sub);
      return true;
    } catch {
      throw new UnauthorizedException('Sesi tidak valid atau sudah berakhir');
    }
  }
}
