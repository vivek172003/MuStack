import { Injectable, NotFoundException, UnauthorizedException, InternalServerErrorException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import * as CryptoJS from 'crypto-js';
import { UserDetails } from './entity/employee.entity';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { RolesLookup } from 'src/roles-lookup/entity/roles.entity';
import { ConfigService } from '@nestjs/config';
 
@Injectable()
export class EmployeeService {
  private readonly secretKey: string;
  constructor(
    @InjectRepository(UserDetails)
    private readonly employeeRepository: Repository<UserDetails>,
    @InjectRepository(RolesLookup)
    private readonly rolesRepository: Repository<RolesLookup>,
    private readonly configService:ConfigService,
    private readonly dataSource: DataSource
  ) {const key = this.configService.get<string>('AES_SECRET_KEY');
    if (!key) {
    throw new Error('AES_SECRET_KEY is not defined in .env');
    }
    this.secretKey = key;}
 
  async findAll(page: number = 1, limit: number = 10) {
    try {
      // Calculate the offset based on page and limit
      const offset = (page - 1) * limit;

      // Query with pagination
      const [employees, totalCountResult] = await Promise.all([
        this.dataSource.query(`
          SELECT urm.fk_user_id, ut.employee_id, ut.employee_name,
          ut.email, rl.role_name, ut.is_active, ut.created_date 
          FROM mustack.user_details ut 
          INNER JOIN mustack.user_role_mapping urm ON ut.pk_user_id = urm.fk_user_id
          INNER JOIN mustack.roles_lookup rl ON rl.pk_role_id = urm.fk_role_id
          LIMIT ${limit} OFFSET ${offset}
        `),
        this.dataSource.query(`
          SELECT COUNT(*) as total FROM mustack.user_details
        `)
      ]);

      // Calculate pagination metadata
      const totalCount = parseInt(totalCountResult[0].total);
      const totalPages = Math.ceil(totalCount / limit);
      
      return {
        statusMessage: "Success",
        responseBody: employees.map((item) => ({
          userID: item.fk_user_id,
          employeeID: item.employee_id, 
          employeeName: item.employee_name,
          email: item.email,
          roleName: item.role_name,
          isActive: item.is_active,
          createdDate: item.created_date
        })),
        pagination: {
          totalCount,
          currentPage: page,
          pageSize: limit,
          totalPages
        }
      };
    } catch (error) {
      throw new InternalServerErrorException('Error fetching employees');
    }
  }

  // Dont Delete this, we can use it to change password
  async changePassword(updateDto: UpdateEmployeeDto){
    try {
      if(!updateDto.email){
        throw new BadRequestException("Invalid email or password")
      }
      if(updateDto.password==updateDto.newPassword){
        throw new BadRequestException("Current Password and New Password can not be same")
      }
      const user = await this.getByEmail(updateDto.email);
      const bytes = CryptoJS.AES.decrypt(updateDto.password, this.secretKey);
      const decryptedPassword = bytes.toString(CryptoJS.enc.Utf8);

      const isPasswordValid = await bcrypt.compare(decryptedPassword, user.password);
      console.log(isPasswordValid)
      if (!isPasswordValid) {
          throw new UnauthorizedException('Invalid email or password');
        }
        const bytes2 = CryptoJS.AES.decrypt(updateDto.newPassword, this.secretKey);
        const decryptedNewPassword = bytes2.toString(CryptoJS.enc.Utf8);
        const hashedNewPassword = await bcrypt.hash(decryptedNewPassword, 10);
      
      Object.assign(user, {...user,password: hashedNewPassword,updated_date: new Date()});
     
      await this.employeeRepository.save(user);
      return {
        message: "password Successfully Changed!!"
      };
    } catch (error) {
      console.error(error)
      throw error
    }
  }

  async toggleStatus(userID: number, updatedBy: number,comments?: string) {
    try {
      const employee = await this.employeeRepository.findOne({ where: { pk_user_id: userID } });
  
      if (!employee) {
        throw new NotFoundException('User Not Found');
      }
  
      const isCurrentlyActive = employee.is_active;
  
      // Deactivating: comments must be provided
      if (isCurrentlyActive && (!comments || comments.trim() === '')) {
        throw new BadRequestException('Comments are required when deactivating a user');
      }
  
      employee.is_active = !isCurrentlyActive;
      employee.updated_by = updatedBy;

      // If deactivating, save comment; if activating, clear comment
      if (!employee.is_active) {
        employee.comments= comments?.trim();
      } else {
        employee.comments = "Activated the User";
      }
  
      const updatedEmployee = await this.employeeRepository.save(employee);
  
      return {
        message: updatedEmployee.is_active ? 'User activated successfully' : 'User deactivated successfully',
      };
    } catch (error) {
      throw new InternalServerErrorException(error.message || 'Error updating employee status');
    }
  }
 
  async getByEmail(email: string) {
    try {
      console.log("hi")
      const employee = await this.employeeRepository.findOne({ where: { email } });
      if (!employee) {
        throw new NotFoundException('Invalid email or password');
      }
      else
      return employee
    } catch (error) {
      throw new NotFoundException('Invalid email or password');
    }
  }

 async searchUsers({
  name,
  userID,
  employeeID,
  email,
  role,
  page = 1,
  limit = 10
}: {
  name?: string;
  userID?: number;
  employeeID?: string;
  email?: string;
  role?: string;
  page: number;
  limit: number;
}) {
  try {
    // Build base query without pagination to search ALL records
    let query = `
      SELECT ud.pk_user_id, ud.employee_id, ud.employee_name, 
             ud.email, rl.role_name, ud.is_active, ud.created_date
      FROM mustack.user_details ud
      INNER JOIN mustack.user_role_mapping urm ON ud.pk_user_id = urm.fk_user_id
      INNER JOIN mustack.roles_lookup rl ON rl.pk_role_id = urm.fk_role_id
      WHERE 1=1
    `;
    
    const queryParams: (string | number)[] = [];
    let paramIndex = 1;
    
    // Add search conditions
    if (name) {
      query += ` AND ud.employee_name ILIKE $${paramIndex}`;
      queryParams.push(`%${name}%`);
      paramIndex++;
    }
    
    if (userID) {
      query += ` AND ud.pk_user_id = $${paramIndex}`;
      queryParams.push(userID);
      paramIndex++;
    }
    
    if (employeeID) {
      query += ` AND ud.employee_id ILIKE $${paramIndex}`;
      queryParams.push(`%${employeeID}%`);
      paramIndex++;
    }
    
    if (email) {
      query += ` AND ud.email ILIKE $${paramIndex}`;
      queryParams.push(`%${email}%`);
      paramIndex++;
    }
    
    if (role) {
      query += ` AND rl.role_name ILIKE $${paramIndex}`;
      queryParams.push(`%${role}%`);
      paramIndex++;
    }
    
    // First get total count using the same filter conditions
    const countQuery = `SELECT COUNT(*) as total FROM (${query}) as subquery`;
    const countResult = await this.dataSource.query(countQuery, queryParams);
    const totalCount = parseInt(countResult[0].total);
    
    // Then add pagination to the original query
    query += ` ORDER BY ud.employee_name
              LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    queryParams.push(limit, (page - 1) * limit);
    
    // Execute the final query
    const employees = await this.dataSource.query(query, queryParams);
    
    // Calculate pagination metadata
    const totalPages = Math.ceil(totalCount / limit);
    
    return {
      statusMessage: "Success",
      responseBody: employees.map((item) => ({
        userID: item.pk_user_id,
        employeeID: item.employee_id,
        employeeName: item.employee_name,
        email: item.email,
        roleName: item.role_name,
        isActive: item.is_active,
        createdDate: item.created_date
      })),
      pagination: {
        totalCount,
        currentPage: page,
        pageSize: limit,
        totalPages
      }
    };
  } catch (error) {
    throw new InternalServerErrorException(
      `Error searching users: ${error.message}`
    );
  }
}


  async filterByRole(roleType: number, page: number = 1, limit: number = 10) {
    try {
      // Calculate the offset based on page and limit
      const offset = (page - 1) * limit;
  
      // Build the base query
      let query = `
        SELECT urm.fk_user_id, ut.employee_id, ut.employee_name,
        ut.email, rl.role_name, ut.is_active, ut.created_date 
        FROM mustack.user_details ut 
        INNER JOIN mustack.user_role_mapping urm ON ut.pk_user_id = urm.fk_user_id
        INNER JOIN mustack.roles_lookup rl ON rl.pk_role_id = urm.fk_role_id
      `;
  
      let countQuery = `
        SELECT COUNT(*) as total 
        FROM mustack.user_details ut 
        INNER JOIN mustack.user_role_mapping urm ON ut.pk_user_id = urm.fk_user_id
        INNER JOIN mustack.roles_lookup rl ON rl.pk_role_id = urm.fk_role_id
      `;
  
      // Add conditions based on roleType
      if (roleType != 0) {
        const whereClause = ` WHERE rl.pk_role_id = '${roleType}'`;
        query += whereClause;
        countQuery += whereClause;
      }
      else{
        throw new BadRequestException("RoleID can not be smaller than 1")
      }
  
      // Append pagination
      query += ` LIMIT ${limit} OFFSET ${offset}`;
  
      // Execute queries
      const [employees, totalCountResult] = await Promise.all([
        this.dataSource.query(query),
        this.dataSource.query(countQuery)
      ]);
  
      // Calculate pagination metadata
      const totalCount = parseInt(totalCountResult[0].total);
      const totalPages = Math.ceil(totalCount / limit);
      
      return {
        statusMessage: "Success",
        responseBody: employees.map((item) => ({
          userID: item.fk_user_id,
          employeeID: item.employee_id, 
          employeeName: item.employee_name,
          email: item.email,
          roleName: item.role_name,
          isActive: item.is_active,
          createdDate: item.created_date
        })),
        pagination: {
          totalCount,
          currentPage: page,
          pageSize: limit,
          totalPages
        }
      };
    } catch (error) {
      throw new InternalServerErrorException('Error filtering employees by role');
    }
  }

  async filterByStatus(status: boolean, page: number = 1, limit: number = 10) {
    try {
      // Normalize the statusType parameter 
      // const normalizedStatus = statusType.toLowerCase();
      
      // Validate status type
      if (typeof(status)!="boolean") {
        throw new BadRequestException(`Invalid status type: ${status}. Must be Boolean`);
      }
      
      // For 'all' status, use the regular findAll method
      // if (normalizedStatus === 'all') {
      //   return this.findAll(page, limit);
      // }
      
      // Convert the status to boolean for database query
      // const isActive = normalizedStatus === 'active';
      
      // Calculate the offset based on page and limit
      const offset = (page - 1) * limit;
      
      // Build the query
      const query = `
        SELECT urm.fk_user_id, ut.employee_id, ut.employee_name,
        ut.email, rl.role_name, ut.is_active, ut.created_date 
        FROM mustack.user_details ut 
        INNER JOIN mustack.user_role_mapping urm ON ut.pk_user_id = urm.fk_user_id
        INNER JOIN mustack.roles_lookup rl ON rl.pk_role_id = urm.fk_role_id
        WHERE ut.is_active = ${status}
        LIMIT ${limit} OFFSET ${offset}
      `;
      
      // Count query for pagination
      const countQuery = `
        SELECT COUNT(*) as total 
        FROM mustack.user_details ut
        WHERE ut.is_active = ${status}
      `;
      
      // Execute queries
      const [employees, totalCountResult] = await Promise.all([
        this.dataSource.query(query),
        this.dataSource.query(countQuery)
      ]);
      
      // Calculate pagination metadata
      const totalCount = parseInt(totalCountResult[0].total);
      const totalPages = Math.ceil(totalCount / limit);
      
      return {
        statusMessage: "Success",
        responseBody: employees.map((item) => ({
          userID: item.fk_user_id,
          employeeID: item.employee_id, 
          employeeName: item.employee_name,
          email: item.email,
          roleName: item.role_name,
          isActive: item.is_active,
          createdDate: item.created_date
        })),
        pagination: {
          totalCount,
          currentPage: page,
          pageSize: limit,
          totalPages
        }
      };
    } catch (error) {
      throw new InternalServerErrorException(`Error filtering employees by status: ${error.message}`);
    }
  }

  async getAllRoles() {
    try {
      const roles = await this.rolesRepository.find({
        select: ['pk_role_id', 'role_name'] 
      });
      
      return {
        statusMessage: "Success",
        responseBody: roles.map(role => ({
          roleID: role.pk_role_id,
          roleName: role.role_name
        }))
      };
    } catch (error) {
      throw new InternalServerErrorException('Error fetching roles');
    }
  }


  
 
}
 
 