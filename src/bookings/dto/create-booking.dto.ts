import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreateBookingDto {
  @ApiProperty({ example: 'John Smith' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  customerName: string;

  @ApiProperty({ example: 'john@example.com' })
  @IsEmail()
  @IsNotEmpty()
  customerEmail: string;

  @ApiProperty({ example: '+94771234567' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  customerPhone: string;

  @ApiProperty({ description: 'ID of an existing service', format: 'uuid' })
  @IsUUID()
  serviceId: string;

  @ApiProperty({ example: '2026-08-15', description: 'Booking date (YYYY-MM-DD)' })
  @IsDateString()
  bookingDate: string;

  @ApiProperty({ example: '14:30', description: 'Booking time (HH:mm, 24h)' })
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, {
    message: 'bookingTime must be in HH:mm 24-hour format',
  })
  bookingTime: string;

  @ApiPropertyOptional({ example: 'Please call before arrival.' })
  @IsOptional()
  @IsString()
  notes?: string;
}
