import { PartialType } from "@nestjs/mapped-types";
import { CreateForumReplyUpvoteDto } from "./create-forum_reply_upvotes.dto";

export class UpdateForumReplyUpvoteDto extends PartialType(CreateForumReplyUpvoteDto){}