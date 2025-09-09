import { PartialType } from "@nestjs/mapped-types";
import { CreateTopicCourseMapDto } from "./create-topic_course_mapping.dto";

export class UpdateTopicCourseMapDto extends PartialType(CreateTopicCourseMapDto) {}
