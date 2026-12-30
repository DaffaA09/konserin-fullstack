import { ThrottlerModule } from '@nestjs/throttler';

// Nest keeps separate IP counters for each route using a throttler guard.
export const RequestLimitsModule = ThrottlerModule.forRoot([
  { limit: 5, ttl: 60_000 },
]);
