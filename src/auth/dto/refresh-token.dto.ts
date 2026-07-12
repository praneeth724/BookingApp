import { ApiProperty } from '@nestjs/swagger';
import { IsJWT, IsNotEmpty } from 'class-validator';

export class RefreshTokenDto {
  @ApiProperty({ description: 'A valid refresh token' })
  @IsJWT()
  @IsNotEmpty()
  refreshToken: string;
}
