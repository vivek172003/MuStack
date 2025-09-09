import { PartialType } from "@nestjs/mapped-types";
import { CreateRequestStatusDto } from "./create-employee-request-status.dto";

export class UpdateRequestStatusDto extends PartialType(CreateRequestStatusDto) {}