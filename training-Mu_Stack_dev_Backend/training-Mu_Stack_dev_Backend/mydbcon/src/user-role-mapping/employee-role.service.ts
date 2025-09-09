import { Injectable, InternalServerErrorException} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserRoleMapping } from './entity/employee-role.entity';
import { UpdateUserRoleMappingDto} from './dto/update-employee-role.dto';

@Injectable()
export class EmployeeRoleService {
  constructor(
    @InjectRepository(UserRoleMapping)
    private readonly employeeRoleRepository: Repository<UserRoleMapping>,
  ) {}
  
  // Fixed update method to handle user role updates properly
  async update(updateDto: UpdateUserRoleMappingDto,userID: number) {
    // Find the existing role mapping for this user
    try{
      const existingMapping = await this.employeeRoleRepository.findOne({
        where: { fk_user_id: updateDto.userID }
      });
  
  
      if (existingMapping) {
        // Update the existing mapping
        existingMapping.fk_role_id = updateDto.roleID ?? existingMapping.fk_role_id;
        existingMapping.updated_date = new Date();
        
        // Add updated_by if it's in the DTO
        if (userID) {
          existingMapping.updated_by = userID;
        }
        
        await this.employeeRoleRepository.save(existingMapping);
        return { success: true, message: "Role updated successfully" };
      } else {
        // Create a new mapping if one doesn't exist
        const newMapping = this.employeeRoleRepository.create({
          fk_user_id: updateDto.userID,
          fk_role_id: updateDto.roleID,
          created_by: userID, // Use updated_by as created_by or default to 1
          created_date: new Date(),
          is_active: true
        });
        
        await this.employeeRoleRepository.save(newMapping);
        return { success: true, message: "Role assignment created successfully" };
      }
    }
    catch(error){
      throw new InternalServerErrorException(error.message)
    }
    
  }

}