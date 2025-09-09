import { Injectable, InternalServerErrorException, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Not } from 'typeorm';
import { RolesLookup } from './entity/roles.entity';
import { CreateRoleDto } from './dto/create-roles.dto';
import { RoleFunction } from '../role-function-mapping/entity/role-function.entity';
import { Function } from 'src/function-lookup/entity/function.entity';
import { ValidationService } from '../validations/validation.service';
import { UpdateRoleDto } from './dto/update-roles.dto';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(RolesLookup)
    private readonly rolesRepository: Repository<RolesLookup>,
    @InjectRepository(RoleFunction)
    private readonly roleFunctionRepository: Repository<RoleFunction>,
    @InjectRepository(Function)
    private readonly functionRepository: Repository<Function>,
    private readonly validationService: ValidationService, // Inject ValidationService
  ) {}

  async create(createRoleDto: CreateRoleDto, userID: number) {
    try {
      await this.validateRoleCreationName(createRoleDto.roleName); // 1. Validate role name
      const inputFunctionIDs = await this.validateFunctionIDs(createRoleDto.functionIDs); // 2. Validate function IDs
      await this.checkDuplicateRoleName(createRoleDto.roleName); // 3. Check for duplicate role name
      await this.checkForDuplicateFunctionalities(createRoleDto.roleName, inputFunctionIDs); // 4. Check for duplicate functionalities
  
      const createdRole = await this.createRole(createRoleDto, userID); // 5. Create the role
      await this.mapFunctionsToRole(createdRole.pk_role_id, inputFunctionIDs, userID); // 6. Map functions to the role
  
      return {
        message: `New Role ${createdRole.role_name} created and mapped with ${inputFunctionIDs.length} functionalities.`,
      };
    } catch (error) {
      console.error('Error while creating role:', error);
      if (error instanceof BadRequestException) throw error;
      throw new InternalServerErrorException('Failed to create role');
    }
  }
  
  private async validateRoleCreationName(roleName: string) {
    const roleNameValidationResult = this.validationService.validateCorrectRoleName(roleName);
    if (!roleNameValidationResult.valid) {
      throw new BadRequestException(roleNameValidationResult.message);
    }
  }
  
  private async validateFunctionIDs(functionIDs: number[] | undefined): Promise<number[]> {
    const inputFunctionIDs = functionIDs || [];
    if (inputFunctionIDs.length === 0) {
      throw new BadRequestException(`Role must have at least one functionality.`);
    }
  
    const existingFunctions = await this.functionRepository.find();
    const validFunctionIDs = existingFunctions.map(func => func.pk_function_id);
    const invalidFunctionIDs = inputFunctionIDs.filter(id => !validFunctionIDs.includes(id));
  
    if (invalidFunctionIDs.length > 0) {
      throw new BadRequestException(`The following function IDs are invalid: ${invalidFunctionIDs.join(', ')}`);
    }
    return inputFunctionIDs;
  }
  
  private async checkDuplicateRoleName(roleName: string) {
    const existingRole = await this.rolesRepository.findOne({ where: { role_name: roleName } });
    if (existingRole) {
      throw new BadRequestException(`Role "${roleName}" already exists`);
    }
  }
  
  private async checkForDuplicateFunctionalities(roleName: string, inputFunctionIDs: number[]) {
      const allRoles = await this.rolesRepository.find({
          relations: ['roleFunction'],
      });
  
      for (const role of allRoles) {
          const existingFunctionIDs = role.roleFunction
              .filter((rf) => rf.is_active)
              .map((rf) => rf.fk_function_id);
          const isSameSet = this.areFunctionIdSetsEqual(inputFunctionIDs, existingFunctionIDs);
  
          if (isSameSet) {
              throw new BadRequestException(
                  `Role ${roleName} has the same functionalities as existing role ${role.role_name}`,
              );
          }
      }
  }
  
  private async createRole(createRoleDto: CreateRoleDto, userID: number) {
    const newRole = this.rolesRepository.create({
      role_name: createRoleDto.roleName,
      is_active: true,
      created_by: userID,
      created_date: new Date(),
      comments: createRoleDto.comments,
    });
    return this.rolesRepository.save(newRole);
  }
  
  private async mapFunctionsToRole(roleId: number, functionIDs: number[], userID: number) {
    const mappings = functionIDs.map((functionId) =>
      this.roleFunctionRepository.create({
        fk_role_id: roleId,
        fk_function_id: functionId,
        is_active: true,
        created_by: userID,
        created_date: new Date(),
        comments: 'Auto-mapped during role creation',
      })
    );
    await this.roleFunctionRepository.save(mappings);
  }
  
  private areFunctionIdSetsEqual(set1: number[], set2: number[]): boolean {
    if (set1.length !== set2.length) {
      return false;
    }
    const sortedSet1 = [...set1].sort((a, b) => a - b);
    const sortedSet2 = [...set2].sort((a, b) => a - b);
    for (let i = 0; i < sortedSet1.length; i++) {
      if (sortedSet1[i] !== sortedSet2[i]) {
        return false;
      }
    }
    return true;
  }
  

  async findAll() {
    try {
      const roles = await this.rolesRepository.find();
      if (roles.length === 0) {
        throw new NotFoundException('Roles Not Found');
      }
      return Promise.all(
        roles.map(async (role) => {
          const roleFunctions = await this.roleFunctionRepository.find({
            where: { fk_role_id: role.pk_role_id },
            relations: ['function'],
          });
          const functions = roleFunctions
            .filter((rf) => rf.function.is_active) // Only include active functions
            .map((rf) => ({
              functionID: rf.function.pk_function_id,
              functionName: rf.function.function_name,
            }));
          return {
            roleID: role.pk_role_id,
            roleName: role.role_name,
            isActive: role.is_active,
            createdDate: role.created_date,
            updatedDate: role.updated_date,
            functions: functions,
          };
        }),
      );
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  }

  async findOne(id: number) {
    try {
      const role = await this.rolesRepository.findOne({ where: { pk_role_id: id } });
      if (!role) {
        throw new NotFoundException(`Role with ID ${id} not found`);
      }

      const roleFunctions = await this.roleFunctionRepository.find({
        where: { fk_role_id: id },
        relations: ['function'],
      });

      const functions = roleFunctions
        .filter((rf) => rf.function.is_active) // Only include active functions
        .map((rf) => ({
          functionID: rf.function.pk_function_id,
          functionName: rf.function.function_name,
        }));

      return {
        roleID: role.pk_role_id,
        roleName: role.role_name,
        isActive: role.is_active,
        comments: role.comments,
        functions: functions,
      };
    } catch (error) {
      throw new InternalServerErrorException(error.message);
    }
  } 

  async update(roleId: number, updateRoleDto: UpdateRoleDto, userID: number) {
    try {
      await this.validateRoleNameUpdate(updateRoleDto.roleName, roleId); // Validate the role name
      const inputFunctionIDs = await this.validateFunctionIDs(updateRoleDto.functionIDs);  // Validate Function IDs
      await this.checkForDuplicateFunctionalitiesOnUpdate(roleId, updateRoleDto.roleName, inputFunctionIDs);

      const existingRole = await this.rolesRepository.findOne({ where: { pk_role_id: roleId } });
      if (!existingRole) {
        throw new NotFoundException(`Role with ID ${roleId} not found`);
      }

      this.updateRoleFields(existingRole, updateRoleDto);
      existingRole.updated_by = userID; // Set the updated_by
      await this.rolesRepository.save(existingRole);

      await this.updateRoleFunctions(roleId, inputFunctionIDs, userID);

      return { message: 'Role updated successfully' };

    } catch (error) {
      console.error('Error while updating role:', error);
      if (error instanceof BadRequestException) throw error;
      throw new InternalServerErrorException('Failed to update role');
    }
  }

  private async validateRoleNameUpdate(roleName: string, roleId: number) {
    if (roleName === '') {
      throw new BadRequestException('Role name should not be empty');
    }

    if (roleName) {
      const roleNameValidationResult = this.validationService.validateCorrectRoleName(roleName);
      if (!roleNameValidationResult.valid) {
        throw new BadRequestException(roleNameValidationResult.message);
      }
      // Check for duplicate, excluding the role being updated
      const existingRoleWithSameName = await this.rolesRepository.findOne({
        where: { role_name: roleName, pk_role_id: Not(roleId) }, // Use Not() from typeorm
      });
      if (existingRoleWithSameName) {
        throw new BadRequestException(`Role name "${roleName}" is already taken.`);
      }
    }
  }

  private updateRoleFields(existingRole: RolesLookup, updateRoleDto: UpdateRoleDto) {
    const roles: Partial<RolesLookup> = {};
    if (updateRoleDto.roleName) roles.role_name = updateRoleDto.roleName;
    if (updateRoleDto.comments) roles.comments = updateRoleDto.comments;
    Object.assign(existingRole, roles);
    existingRole.updated_date = new Date();
  }

  private async updateRoleFunctions(roleId: number, functionIDs: number[], userID: number) {
     if (Array.isArray(functionIDs)) {
      if (functionIDs.length === 0) {
        throw new BadRequestException(`Role must have at least one functionality.`);
      }
      const existingFunctions = await this.functionRepository.find();
      const validFunctionIDs = existingFunctions.map(func => func.pk_function_id);
      const invalidFunctionIDs = functionIDs.filter(id => !validFunctionIDs.includes(id));

      if (invalidFunctionIDs.length > 0) {
        throw new BadRequestException(`The following function IDs are invalid: ${invalidFunctionIDs.join(', ')}`);
      }
      // Step 1: Remove all existing mappings for this role
      await this.roleFunctionRepository.delete({ fk_role_id: roleId });

      // Step 2: Create new mappings
      const newMappings = functionIDs.map(functionId => ({
        fk_role_id: roleId,
        fk_function_id: functionId,
        created_date: new Date(),
        created_by: userID,
        comments: null,
      }));

      // Step 3: Save new mappings
      if (newMappings.length > 0) {
        await this.roleFunctionRepository.save(newMappings);
      }
    }
  }

    private async checkForDuplicateFunctionalitiesOnUpdate(roleId: number, roleName: string, inputFunctionIDs: number[]) {
    const allRoles = await this.rolesRepository.find({
      relations: ['roleFunction'],
    });

    for (const role of allRoles) {
      if (role.pk_role_id === roleId) continue; // Skip the role being updated

      const existingFunctionIDs = role.roleFunction
        .filter((rf) => rf.is_active)
        .map((rf) => rf.fk_function_id);
      const isSameSet = this.areFunctionIdSetsEqual(inputFunctionIDs, existingFunctionIDs);

      if (isSameSet) {
        throw new BadRequestException(
          `Role ${roleName} has the same functionalities as existing role ${role.role_name}`,
        );
      }
    }
  }

  async delete(roleID: number, comments?: string) {
    try {
      const role = await this.rolesRepository.findOne({ where: { pk_role_id: roleID } });
      if (!role) {
        throw new NotFoundException('Role Not Found');
      }

      const newIsActive = !role.is_active;
      const updateData: Partial<RolesLookup> = { is_active: newIsActive };

      // Enforce comments for deactivation
      if (!newIsActive && !comments?.trim()) {
        throw new BadRequestException('Reason for deactivation is required.');
      }

      // Set comments to the provided value for deactivation, and null for activation
      if (!newIsActive) {
        updateData.comments = comments?.trim() || null; // Trim and set, or null if empty
      } else {
        updateData.comments = null;
      }

      const result = await this.rolesRepository.update({ pk_role_id: roleID }, updateData);

      if (result.affected && result.affected > 0) {
        if (newIsActive) {
          return { message: `The role ${role.role_name} is successfully activated` };
        } else {
          return { message: `The role ${role.role_name} is successfully deactivated` };
        }
      }
      return { message: 'Failed to update role status' };
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException(error.message);
    }
  }

}