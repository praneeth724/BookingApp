import { PartialType } from '@nestjs/mapped-types';
import { CreateServiceDto } from './create-service.dto';

// All fields optional; reuses the same validation rules as creation.
export class UpdateServiceDto extends PartialType(CreateServiceDto) {}
