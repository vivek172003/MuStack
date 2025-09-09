import { PartialType } from "@nestjs/mapped-types";
import { CreateUserSubtopicMappingDto } from "./create-user-subtopic-mapping-dto";

export class UpdateUserSubtopicMappingDto extends PartialType(CreateUserSubtopicMappingDto){}