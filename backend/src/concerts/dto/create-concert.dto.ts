import {
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsInt,
  Max,
  Matches,
  IsUrl,
  MaxLength,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';

export class CreateConcertDto {
  @IsString()
  @Matches(/\S/)
  @IsNotEmpty({ message: 'Nama konser wajib diisi' })
  @MinLength(3, { message: 'Nama konser minimal 3 karakter' })
  name: string;

  @IsString()
  @Matches(/\S/)
  @IsNotEmpty({ message: 'Nama artis atau band wajib diisi' })
  @MinLength(2, { message: 'Nama artis minimal 2 karakter' })
  artist: string;

  @IsString()
  @IsIn(['Lokal', 'Internasional'], {
    message: 'Kategori harus Lokal atau Internasional',
  })
  category: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString(
    { strict: true },
    { message: 'Format tanggal harus valid (YYYY-MM-DD)' },
  )
  date: string;

  @IsString()
  @Matches(/\S/)
  @IsNotEmpty({ message: 'Lokasi konser wajib diisi' })
  @MinLength(3, { message: 'Lokasi konser minimal 3 karakter' })
  location: string;

  @Max(2147483647)
  @IsInt({ message: 'Harga tiket harus berupa angka' })
  @Min(0, { message: 'Harga tiket tidak boleh negatif' })
  ticketPrice: number;

  @IsString()
  @IsIn(['Tersedia', 'Segera hadir', 'Habis'], {
    message: 'Status harus Tersedia, Segera hadir, atau Habis',
  })
  status: string;

  @IsOptional()
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  time?: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString(
    { strict: true },
    { message: 'Format tanggal pre-sale harus valid (YYYY-MM-DD)' },
  )
  preSale?: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString(
    { strict: true },
    { message: 'Format tanggal general sale harus valid (YYYY-MM-DD)' },
  )
  generalSale?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;
  @IsOptional() @IsString() @MaxLength(200) venue?: string;
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  posterUrl?: string;
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  ticketUrl?: string;
}
