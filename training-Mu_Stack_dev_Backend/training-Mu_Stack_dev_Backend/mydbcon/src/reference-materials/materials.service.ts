import { BadRequestException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { ReferenceMaterial } from './entity/materials.entity';
import { CreateMaterialDto } from './dto/create-materials.dto';
import { UpdateMaterialDto } from './dto/update-materials.dto';
import { CoursesLookup } from 'src/courses-lookup/entity/courses.entity';

@Injectable()
export class MaterialsService {
  constructor(
    @InjectRepository(ReferenceMaterial)
    private readonly materialRepository: Repository<ReferenceMaterial>,

    @InjectRepository(CoursesLookup)
    private readonly courseRepository: Repository<CoursesLookup>,
    
    private readonly dataSource: DataSource,
  ) {}

  async create(userID: number, createMaterialDto: CreateMaterialDto): Promise<any> {
    try {
      console.log("Received DTO:", createMaterialDto);
      console.log("User ID from JWT token:", userID);
  
      if (isNaN(createMaterialDto.courseID)) {
        throw new BadRequestException('Invalid course ID');
      }
  
      const courseId = Number(createMaterialDto.courseID);
  
      const course = await this.courseRepository.findOne({
        where: { pk_course_id: courseId },
      });
  
      if (!course) {
        throw new NotFoundException('Course not found');
      }
  
      // Create the new material with userID from JWT token
      const newMaterial = this.materialRepository.create({
        fk_course_id: courseId,
        material_title: createMaterialDto.materialTitle,
        material_description: createMaterialDto.materialDescription,
        reference_material_path: createMaterialDto.referenceMaterialPath,
        created_by: userID, // This comes from JWT token, no need to send in DTO
        comments: createMaterialDto.comments,
      });
  
      const savedMaterial = await this.materialRepository.save(newMaterial);
      
      // Transform the entity to camelCase for the response
      const transformedMaterial = {
        referenceMaterialID: savedMaterial.pk_reference_material_id,
        courseID: savedMaterial.fk_course_id,
        materialTitle: savedMaterial.material_title,
        materialDescription: savedMaterial.material_description,
        referenceMaterialPath: savedMaterial.reference_material_path,
        createdBy: userID,
        comments: savedMaterial.comments,
        createdDate: savedMaterial.created_date
      };
  
      return {
        message: "Successfully created a reference material",
        responseBody: {
          material: transformedMaterial
        }
      };
    } catch (error) {
      console.error("Error in create():", error);
      throw error;
    }
  }

  async findAll() {
    try {
      // Get metadata for dynamic schema access
      const coursesEntity = this.dataSource.getMetadata(CoursesLookup);
      const coursesTableName = `${coursesEntity.schema ? coursesEntity.schema + '.' : ''}${coursesEntity.tableName}`;
      
      // Reference materials with joined course title and user details
      const materialsQuery = `
        SELECT 
          rm.pk_reference_material_id,
          rm.fk_course_id,
          cl.course_title,
          rm.material_title,
          rm.reference_material_path,
          rm.material_description,
          rm.is_active,
          rm.created_by,
          creator.employee_name AS created_by_name,
          rm.created_date,
          rm.updated_by,
          updater.employee_name AS updated_by_name,
          rm.updated_date
        FROM mustack.reference_materials rm
        JOIN ${coursesTableName} cl ON rm.fk_course_id = cl.pk_course_id
        LEFT JOIN mustack.user_details creator ON rm.created_by = creator.pk_user_id
        LEFT JOIN mustack.user_details updater ON rm.updated_by = updater.pk_user_id
      `;
      
      console.log("Executing materials query:", materialsQuery);
      const materials = await this.dataSource.query(materialsQuery);
  
      // Rest of the function remains the same...
      const transformedMaterials = materials.map((material) => ({
        referenceMaterialID: material.pk_reference_material_id,
        courseID: material.fk_course_id,
        courseName: material.course_title,
        materialTitle: material.material_title,
        materialPath: material.reference_material_path ?? "#",
        materialDescription: material.material_description ?? "No description available",
        isActive: material.is_active ?? true,
        createdBy: material.created_by,
        createdByName: material.created_by_name ?? "Unknown",
        materialDate: material.created_date ? new Date(material.created_date).toISOString() : new Date().toISOString(),
        updatedBy: material.updated_by,
        updatedByName: material.updated_by_name,
        updatedDate: material.updated_date ? new Date(material.updated_date).toISOString() : null,
      }));
      
      return {
        message: "Reference materials and courses fetched successfully",
        responseBody: transformedMaterials
      };
    } catch (error) {
      console.error("Error in findAll():", error);
      throw new InternalServerErrorException("Failed to retrieve reference materials");
    }
  }

  async findOne(materialId: number): Promise<ReferenceMaterial> {
    try {
      const material = await this.materialRepository.findOne({
        where: { pk_reference_material_id: materialId },
        relations: ['createdBy', 'updatedBy', 'course']
      });

      if (!material) {
        throw new NotFoundException('Material not found');
      }

      return material;
    } catch (error) {
      console.error("Error in findOne():", error);
      throw error;
    }
  }

  async findByCourseID(courseID: number): Promise<any[]> {
    try {
      console.log("Looking for materials for courseID:", courseID);
      
      const query = `
        SELECT 
          rm.pk_reference_material_id,
          rm.fk_course_id,
          cl.course_title,
          rm.material_title,
          rm.reference_material_path,
          rm.material_description,
          rm.is_active,
          rm.created_by,
          creator.employee_name AS created_by_name,
          rm.created_date,
          rm.updated_by,
          updater.employee_name AS updated_by_name,
          rm.updated_date
        FROM mustack.reference_materials rm
        JOIN mustack.courses_lookup cl ON rm.fk_course_id = cl.pk_course_id
        LEFT JOIN mustack.user_details creator ON rm.created_by = creator.pk_user_id
        LEFT JOIN mustack.user_details updater ON rm.updated_by = updater.pk_user_id
        WHERE rm.fk_course_id = $1 AND rm.is_active = true
      `;
      
      const results = await this.dataSource.query(query, [courseID]);
      
      console.log("Found materials:", results);
  
      // Always return an array
      return Array.isArray(results) ? results : [];
    } catch (error) {
      console.error("Error in findByCourseID():", error);
      throw new InternalServerErrorException("Failed to retrieve materials for the course");
    }
  }  
  
  async update(materialId: number, updateMaterialDto: UpdateMaterialDto, userID: number): Promise<ReferenceMaterial> {
    try {
      // Find the material without relations to avoid potential TypeORM issues
      const material = await this.materialRepository.findOne({
        where: { pk_reference_material_id: materialId }
      });
  
      if (!material) {
        throw new NotFoundException('Material not found');
      }
  
      // Log received DTO for debugging
      console.log('Update DTO received:', updateMaterialDto);
      
      // Map camelCase DTO to snake_case entity
      if (updateMaterialDto.courseID !== undefined) {
        // Ensure courseID exists in the courses table
        const course = await this.courseRepository.findOne({
          where: { pk_course_id: Number(updateMaterialDto.courseID) }
        });
        
        if (!course) {
          throw new NotFoundException(`Course with ID ${updateMaterialDto.courseID} not found`);
        }
        
        material.fk_course_id = Number(updateMaterialDto.courseID);
        console.log('Setting course ID to:', material.fk_course_id);
      }
      
      // Set other fields
      if (updateMaterialDto.materialTitle !== undefined) {
        material.material_title = updateMaterialDto.materialTitle;
      }
      if (updateMaterialDto.materialDescription !== undefined) {
        material.material_description = updateMaterialDto.materialDescription;
      }
      if (updateMaterialDto.referenceMaterialPath !== undefined) {
        material.reference_material_path = updateMaterialDto.referenceMaterialPath;
      }
      if (updateMaterialDto.updatedBy !== undefined) {
        material.updated_by = userID;
      }
      if (updateMaterialDto.comments !== undefined) {
        material.comments = updateMaterialDto.comments;
      }
  
      // Save with query runner for better transaction control
      const queryRunner = this.dataSource.createQueryRunner();
      await queryRunner.connect();
      await queryRunner.startTransaction();
      
      try {
        // Use raw SQL update for the case when TypeORM has issues with foreign keys
        if (updateMaterialDto.courseID !== undefined) {
          await queryRunner.query(
            `UPDATE mustack.reference_materials 
             SET fk_course_id = $1 
             WHERE pk_reference_material_id = $2`,
            [Number(updateMaterialDto.courseID), materialId]
          );
        }
        
        // Let TypeORM handle the rest of the updates
        const updatedMaterial = await queryRunner.manager.save(ReferenceMaterial, material);
        
        await queryRunner.commitTransaction();
        console.log('Updated material:', updatedMaterial);
        
        return updatedMaterial;
      } catch (err) {
        await queryRunner.rollbackTransaction();
        throw err;
      } finally {
        await queryRunner.release();
      }
    } catch (error) {
      console.error("Error in update():", error);
      throw new InternalServerErrorException("Failed to update material");
    }
  }

  async toggleIsActive(materialId: number, comments: string, updatedBy: number): Promise<ReferenceMaterial> {
    try {
      const material = await this.findOne(materialId);
  
      // Toggle the is_active flag (or initialize it if undefined)
      material.is_active = !material.is_active;
      
      // Update comments and updatedBy fields
      material.comments = comments;
      material.updated_by = updatedBy;
      material.updated_date = new Date();
  
      const updatedMaterial = await this.materialRepository.save(material);
      return updatedMaterial;
    } catch (error) {
      console.error('Error in toggleIsActive():', error);
      throw new InternalServerErrorException('Failed to toggle active status');
    }
  }
}