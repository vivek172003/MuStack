import { Injectable, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { UserRequestMapping } from './entity/employee-request.entity';
import { RequestStatusLookup } from 'src/request-status-lookup/entity/employee-request-status.entity';
import { RolesLookup } from 'src/roles-lookup/entity/roles.entity';
import { UserRoleMapping } from 'src/user-role-mapping/entity/employee-role.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';

@Injectable()
export class EmployeeRequestService {
  constructor(
    @InjectRepository(UserRequestMapping)
    private readonly userRequestMappingRepository: Repository<UserRequestMapping>,
    @InjectRepository(RequestStatusLookup)
    private readonly requestStatusLookupRepository: Repository<RequestStatusLookup>,
    @InjectRepository(RolesLookup)
    private readonly rolesLookupRepository: Repository<RolesLookup>,
    @InjectRepository(UserRoleMapping)
    private readonly userRoleMappingRepository: Repository<UserRoleMapping>,
    @InjectRepository(UserDetails)
    private readonly userDetailsRepository: Repository<UserDetails>,
  ) {}

  async createUserRequest(createDto: Partial<any>): Promise<UserRequestMapping> {
    try {
      
      // Ensure email field is not null
      if (!createDto.email) {
        throw new Error('Email is required');
      }
      
      // Map camelCase to snake_case for db entity
      const entityData = {
        employee_id: createDto.employeeId,
        employee_name: createDto.employeeName,
        email: createDto.email,
        phone_number: createDto.phoneNumber || null, // Explicitly set to null if not provided
        fk_user_request_status_id: createDto.fkUserRequestStatusId,
        request_status_comment: createDto.requestStatusComment,
        fk_action_taker_id: createDto.fkActionTakerId,
        updated_by: createDto.updatedBy
      };
      
      const newRequest = this.userRequestMappingRepository.create(entityData);
      return await this.userRequestMappingRepository.save(newRequest);
    } catch (error) {
      console.error('Error in createUserRequest:', error);
      throw new InternalServerErrorException('Failed to create user request: ' + error.message);
    }
  }
// this should be strongly typed
async findAll(declinedOnly = false, page = 1, limit = 10): Promise<any> {
  try {
    const whereCondition = declinedOnly ? { fk_user_request_status_id: 2 } : { fk_user_request_status_id: 1 };
    
    // Calculate skip for pagination
    const skip = (page - 1) * limit;
    
    // Get total count
    const totalCount = await this.userRequestMappingRepository.count({
      where: whereCondition,
    });
    
    // Get paginated records
    const records = await this.userRequestMappingRepository.find({
      where: whereCondition,
      skip: skip,
      take: limit,
      order: { created_date: 'DESC' }
    });
    
    // Map records to DTO format
    const items = records.map(record => ({
      userRequestID: record.pk_user_request_id,
      employeeID: record.employee_id,
      employeeName: record.employee_name,
      email: record.email,
      phoneNumber: record.phone_number,
      createdDate: record.created_date,
      userRequestStatusID: record.fk_user_request_status_id,
      requestStatusComment: record.request_status_comment,
      actionTakerID: record.fk_action_taker_id,
    }));
    
    // Return paginated response
    return {
      items,
      meta: {
        totalItems: totalCount,
        itemCount: items.length,
        itemsPerPage: limit,
        totalPages: Math.ceil(totalCount / limit),
        currentPage: page,
      }
    };
  } catch (error) {
    console.error('Error in findAll:', error);
    throw new InternalServerErrorException('Failed to fetch user requests');
  }
}

  async declineUserRequest(userRequestId: number, requestStatusComment: string): Promise<UserRequestMapping> {
    try {
      const rejectedStatus = await this.requestStatusLookupRepository.findOne({
        where: { user_request_status_text: 'rejected' },
      });

      if (!rejectedStatus) {
        throw new NotFoundException(`Request status 'rejected' not found in lookup table`);
      }

      const userRequest = await this.userRequestMappingRepository.findOne({
        where: { pk_user_request_id: userRequestId },
      });

      if (!userRequest) {
        throw new NotFoundException(`User Request with ID ${userRequestId} not found`);
      }

      userRequest.fk_user_request_status_id = rejectedStatus.pk_user_request_status_id;
      userRequest.request_status_comment = requestStatusComment;
      await this.userRequestMappingRepository.save(userRequest);

      return userRequest;
    } catch (error) {
      console.error('Error in declineUserRequest:', error);
      throw error;
    }
  }

  async approveUserRequest(
    userRequestId: number,
    roleName: string,
    userID: number,
  ): Promise<UserRequestMapping> {
    try {
      const acceptedStatus = await this.requestStatusLookupRepository.findOne({
        where: { user_request_status_text: 'accepted' },
      });

      if (!acceptedStatus) {
        throw new NotFoundException(`Request status 'accepted' not found in lookup table`);
      }

      const userRequest = await this.userRequestMappingRepository.findOne({
        where: { pk_user_request_id: userRequestId },
      });

      if (!userRequest) {
        throw new NotFoundException(`User Request with ID ${userRequestId} not found`);
      }

      const role = await this.rolesLookupRepository.findOne({ where: { role_name: roleName } });

      if (!role) {
        throw new NotFoundException(`Role '${roleName}' not found in role lookup table`);
      }

      const hashedPassword = await bcrypt.hash('Musigma@10', 10);

      const newUser = this.userDetailsRepository.create({
        employee_id: userRequest.employee_id,
        employee_name: userRequest.employee_name,
        email: userRequest.email,
        password: hashedPassword,
        created_by: userID,
      });

      await this.userDetailsRepository.save(newUser);

      const userRole = this.userRoleMappingRepository.create({
        fk_user_id: newUser.pk_user_id,
        fk_role_id: role.pk_role_id,
        created_by: userID,
      });

      await this.userRoleMappingRepository.save(userRole);

      userRequest.fk_user_request_status_id = acceptedStatus.pk_user_request_status_id;
      userRequest.fk_action_taker_id = userID;
      await this.userRequestMappingRepository.save(userRequest);

      return userRequest;
    } catch (error) {
      console.error('Error in approveUserRequest:', error);
      throw error;
    }
  }

// Add this new method to your service
async searchRequests(
  searchTerm: string,
  searchFields: string[] = ['employee_id', 'employee_name', 'email'],
  declinedOnly: boolean = false,
  page: number = 1,
  limit: number = 10
): Promise<any> {
  try {
    console.log(`Searching for "${searchTerm}" in fields: ${searchFields.join(', ')}`);
    
    // Create base query builder
    const queryBuilder = this.userRequestMappingRepository.createQueryBuilder('urm');
    
    // Add condition for request status
    const statusCondition = declinedOnly ? 2 : 1; // 1 for pending, 2 for declined
    queryBuilder.where('urm.fk_user_request_status_id = :statusId', { statusId: statusCondition });
    
    // Add search conditions if searchTerm is provided
    if (searchTerm && searchTerm.trim() !== '') {
      // First search condition (don't use AND yet)
      let searchAdded = false;
      
      searchFields.forEach((field, index) => {
        // For the first field, use where or andWhere based on status condition
        if (!searchAdded) {
          queryBuilder.andWhere(`CAST(urm.${field} AS TEXT) ILIKE :searchTerm${index}`, { 
            [`searchTerm${index}`]: `%${searchTerm}%` 
          });
          searchAdded = true;
        } else {
          // For subsequent fields, use OR
          queryBuilder.orWhere(`CAST(urm.${field} AS TEXT) ILIKE :searchTerm${index}`, { 
            [`searchTerm${index}`]: `%${searchTerm}%` 
          });
        }
      });
    }
    
    // Get total count for pagination
    const totalCount = await queryBuilder.getCount();
    
    // Add pagination
    queryBuilder
      .orderBy('urm.created_date', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);
    
    // Execute query
    const records = await queryBuilder.getMany();
    
    // Map records to DTO format (same as in findAll method)
    const items = records.map(record => ({
      userRequestID: record.pk_user_request_id,
      employeeID: record.employee_id,
      employeeName: record.employee_name,
      email: record.email,
      phoneNumber: record.phone_number,
      createdDate: record.created_date,
      userRequestStatusID: record.fk_user_request_status_id,
      requestStatusComment: record.request_status_comment,
      actionTakerID: record.fk_action_taker_id,
    }));
    
    // Return paginated response
    return {
      items,
      meta: {
        totalItems: totalCount,
        itemCount: items.length,
        itemsPerPage: limit,
        totalPages: Math.ceil(totalCount / limit),
        currentPage: page,
        searchTerm: searchTerm || '',
      }
    };
  } catch (error) {
    console.error('Error in searchRequests:', error);
    throw new InternalServerErrorException('Failed to search user requests: ' + error.message);
  }
}

}