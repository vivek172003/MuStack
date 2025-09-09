import { PartialType } from "@nestjs/mapped-types";
import { CreateUserTopicMappingDto } from "./create-employee-topic-map.dto";

export class UpdateUserTopicMappingDto extends PartialType(CreateUserTopicMappingDto) {}
