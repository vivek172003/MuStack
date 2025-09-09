import { PartialType } from "@nestjs/mapped-types";
import { CreateUserRequestMappingDto } from "./create-employee-request.dto";

export class UpdateUserRequestMappingDto extends PartialType(CreateUserRequestMappingDto) {}