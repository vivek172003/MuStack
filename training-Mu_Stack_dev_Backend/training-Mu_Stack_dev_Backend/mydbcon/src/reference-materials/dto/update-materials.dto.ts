import { ApiProperty } from '@nestjs/swagger';

export class UpdateMaterialDto {
  @ApiProperty()
  referenceMaterialID: number;

  @ApiProperty({
    description: 'The ID of the course associated with the material',
    example: 101,
    required: false,
  })
  courseID?: number;

  @ApiProperty()
  materialTitle?: string;

  @ApiProperty()
  materialDescription?: string;

  @ApiProperty()
  referenceMaterialPath?: string;

  @ApiProperty()
  createdBy?: number;

  @ApiProperty()
  updatedBy?: number;

  @ApiProperty()
  comments?: string;
}