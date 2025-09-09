import { PartialType } from '@nestjs/mapped-types';
import { CreateUserDetailsDto } from './create-employee.dto';

export class UpdateEmployeeDto extends PartialType(CreateUserDetailsDto) {}
