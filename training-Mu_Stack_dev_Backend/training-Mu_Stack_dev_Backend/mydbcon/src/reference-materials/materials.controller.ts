import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  NotFoundException,
  Query,
  BadRequestException,
  UseGuards,
  Req,
  Patch,
  InternalServerErrorException,
} from '@nestjs/common';
import { MaterialsService } from './materials.service';
import { CreateMaterialDto } from './dto/create-materials.dto';
import { UpdateMaterialDto } from './dto/update-materials.dto';
import { ApiTags,  ApiBearerAuth,ApiBody } from '@nestjs/swagger';
import { AuthGuard } from 'src/auth/auth.guard';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { Permissions } from 'src/auth/permissions.decorator';
import { ValidationService } from 'src/validations/validation.service';

@ApiTags('ReferenceMaterials')
@ApiBearerAuth()
@UseGuards(AuthGuard, PermissionsGuard)
@Controller('reference-materials')
export class MaterialsController {
  constructor(
    private readonly materialsService: MaterialsService,
    private readonly validationService: ValidationService,
  ) {}

  @Permissions(33)
  @Post()
  async create(@Req() request: any, @Body() createMaterialDto: CreateMaterialDto): Promise<any> {
    const userID = request.user.userID;

    // Validate materialTitle
    const titleValidation = this.validationService.validateForumText(createMaterialDto.materialTitle);
    if (!titleValidation.valid) {
      throw new BadRequestException(`Material title: ${titleValidation.message}`);
    }

    // Validate materialDescription
    const descValidation = this.validationService.validateForumText(createMaterialDto.materialDescription);
    if (!descValidation.valid) {
      throw new BadRequestException(`Material description: ${descValidation.message}`);
    }

    // Validate referenceMaterialPath (must be a valid URL)
    if (!this.validationService.isValidURL(createMaterialDto.referenceMaterialPath)) {
      throw new BadRequestException('Reference material path must be a valid URL');
    }

    // Validate comments (required)
    const commentValidation = this.validationService.validateForumText(createMaterialDto.comments);
    if (!commentValidation.valid) {
      throw new BadRequestException(`Comments: ${commentValidation.message}`);
    }

    // Validate courseID
    const courseValidation = this.validationService.validateCourseID(createMaterialDto.courseID);
    if (!courseValidation.valid) {
      throw new BadRequestException(courseValidation.message);
    }

    try {
      const materialResponse = await this.materialsService.create(userID, {
        ...createMaterialDto,
        materialTitle: titleValidation.normalizedText || createMaterialDto.materialTitle,
        materialDescription: descValidation.normalizedText || createMaterialDto.materialDescription,
        comments: commentValidation.normalizedText || createMaterialDto.comments,
      });
      return materialResponse;
    } catch (error) {
      console.error('Error in create():', error);
      throw error;
    }
  }

  @Permissions(27)
  @Get()
  async find(@Req() request: any, @Query('courseID') courseId?: string): Promise<{ responseBody: any }> {
    try {
      if (courseId) {
        const parsedCourseId = Number(courseId);
        const courseValidation = this.validationService.validateCourseID(parsedCourseId);
        if (!courseValidation.valid) {
          throw new BadRequestException(courseValidation.message);
        }

        const materials = await this.materialsService.findByCourseID(parsedCourseId);
        if (!materials.length) {
          throw new NotFoundException('No reference materials found for this course.');
        }

        const transformedMaterials = materials.map((material) => ({
          referenceMaterialID: material.pk_reference_material_id,
          materialTitle: material.material_title,
          materialPath: material.reference_material_path ?? '#',
          materialDescription: material.material_description ?? 'No description available',
          isActive: material.is_active ?? true,
          createdBy: material.created_by,
          createdByName: material.created_by_name ?? 'Unknown',
          materialDate: material.created_date ? new Date(material.created_date).toISOString() : new Date().toISOString(),
          updatedBy: material.updated_by,
          updatedByName: material.updated_by_name,
          updatedDate: material.updated_date ? new Date(material.updated_date).toISOString() : null,
        }));

        return {
          responseBody: transformedMaterials,
        };
      }

      // No courseID => return all materials and course list
      const { responseBody } = await this.materialsService.findAll();
      return { responseBody };
    } catch (error) {
      console.error('Error in find():', error);
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to retrieve reference materials.');
    }
  }

  @Permissions(64)
  @Put()
  async update(@Req() request: any, @Body() updateMaterialDto: UpdateMaterialDto) {
    const userID = request.user.userID;
    if (!updateMaterialDto.referenceMaterialID) {
      throw new BadRequestException('referenceMaterialID is required');
    }

    const id = Number(updateMaterialDto.referenceMaterialID);
    if (isNaN(id)) {
      throw new BadRequestException('referenceMaterialID must be a valid number');
    }

    // Validate materialTitle
    const titleValidation = this.validationService.validateForumText(updateMaterialDto.materialTitle);
    if (!titleValidation.valid) {
      throw new BadRequestException(`Material title: ${titleValidation.message}`);
    }

    // Validate materialDescription
    const descValidation = this.validationService.validateForumText(updateMaterialDto.materialDescription);
    if (!descValidation.valid) {
      throw new BadRequestException(`Material description: ${descValidation.message}`);
    }

    // Validate materialPath (must be a valid URL)
    if (!this.validationService.isValidURL(updateMaterialDto.referenceMaterialPath)) {
      throw new BadRequestException('Material path must be a valid URL');
    }

    // Validate comments (required)
    const commentValidation = this.validationService.validateForumText(updateMaterialDto.comments);
    if (!commentValidation.valid) {
      throw new BadRequestException(`Comments: ${commentValidation.message}`);
    }

    // Validate courseID
    const courseValidation = this.validationService.validateCourseID(updateMaterialDto.courseID);
    if (!courseValidation.valid) {
      throw new BadRequestException(courseValidation.message);
    }

    try {
      const updatedMaterial = await this.materialsService.update(id, {
        ...updateMaterialDto,
        materialTitle: titleValidation.normalizedText || updateMaterialDto.materialTitle,
        materialDescription: descValidation.normalizedText || updateMaterialDto.materialDescription,
        referenceMaterialPath: updateMaterialDto.referenceMaterialPath,
        comments: commentValidation.normalizedText || updateMaterialDto.comments,
      }, userID);

      return {
        responseBody: {
          referenceMaterialID: updatedMaterial.pk_reference_material_id,
          materialTitle: updatedMaterial.material_title,
          materialPath: updatedMaterial.reference_material_path,
          materialDescription: updatedMaterial.material_description,
          courseID: updatedMaterial.fk_course_id,
          isActive: updatedMaterial.is_active,
          updatedBy: updatedMaterial.updated_by,
          updatedDate: updatedMaterial.updated_date,
        },
      };
    } catch (error) {
      console.error('Error in update():', error);
      throw error;
    }
  }

  @Permissions(65)
  @Patch()
  @ApiBody({
    description: 'Request body to toggle the active status of a reference material',
    type: () => ({
      referenceMaterialID: Number,
      comments: String,
    }),
    schema: {
      type: 'object',
      properties: {
        referenceMaterialID: {
          type: 'number',
          description: 'The ID of the reference material to update',
          example: 1,
        },
        comments: {
          type: 'string',
          description: 'Comments explaining the reason for toggling the active status',
          example: 'Toggling active status due to updated content',
        },
      },
      required: ['referenceMaterialID', 'comments'],
    },
  })
  async toggleIsActive(@Req() request: any, @Body() body: { referenceMaterialID: number, comments: string }) {
    if (!body.referenceMaterialID) {
      throw new BadRequestException('referenceMaterialID is required');
    }

    const id = Number(body.referenceMaterialID);
    if (isNaN(id)) {
      throw new BadRequestException('referenceMaterialID must be a valid number');
    }

    // Validate comments
    const commentValidation = this.validationService.validateForumText(body.comments);
    if (!commentValidation.valid) {
      throw new BadRequestException(`Comments: ${commentValidation.message}`);
    }

    try {
      const userID = request.user.userID;
      const result = await this.materialsService.toggleIsActive(
        id,
        commentValidation.normalizedText || body.comments,
        userID,
      );
      return {
        statusMessage: 'Reference Material active status updated successfully',
        isActive: result.is_active,
        comments: result.comments,
      };
    } catch (error) {
      console.error('Error in toggleIsActive():', error);
      throw error;
    }
  }
}