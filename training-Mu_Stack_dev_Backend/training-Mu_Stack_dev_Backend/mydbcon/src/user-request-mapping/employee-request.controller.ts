import { 
  Controller, Get, Post, Body, HttpException, HttpStatus, 
  Patch,
  UseGuards,
  Req,
  Query,
  BadRequestException
} from '@nestjs/common';
import { EmployeeRequestService } from './employee-request.service';
import { ApiTags, ApiBody, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { CreateUserRequestMappingDto } from './dto/create-employee-request.dto';
import { AuthGuard } from 'src/auth/auth.guard';
import { ValidationService } from 'src/validations/validation.service';
import { PermissionsGuard } from 'src/auth/permissions.guard';
import { Permissions } from 'src/auth/permissions.decorator';
// all required imports

@ApiTags('RequestAccess')
@ApiBearerAuth()
@Controller('request-access')
// ApiTags('RequestAccess') decorator is used to group the endpoints in Swagger UI
// ApiBearerAuth() decorator is used to indicate that the endpoints require authentication
// and authorization for swgger UI
// The controller handles the requests related to employee access requests

export class EmployeeRequestController {
  constructor(
    private readonly employeeRequestService: EmployeeRequestService,
    private readonly validationService:ValidationService
  ) {}

// The constructor injects the EmployeeRequestService and ValidationService
// The EmployeeRequestService handles the business logic related to employee requests
// The ValidationService handles the validation of input data


  @UseGuards(AuthGuard,PermissionsGuard)
  @Permissions(77)
  @Get()
  // This endpoint retrieves all employee requests
  // It uses the GET HTTP method


  @ApiQuery({ name: 'declinedUsers', type: Boolean, required: false })
  @ApiQuery({ name: 'page', type: Number, required: false })
  @ApiQuery({ name: 'limit', type: Number, required: false })
// ApiQuery decorators are used to document the query parameters in Swagger UI


  async findAll(
    @Req() request: any, // The request object contains information about the HTTP request
    @Query('declinedUsers') declinedUsers?: string, 
    @Query('page') page?: number,
    @Query('limit') limit?: number
  ){
    // This method retrieves all employee requests
    try {
      const isDeclinedUsers = declinedUsers?.toString().toLowerCase() === 'true';
      const pageNumber = page ? parseInt(page.toString()) : 1;
      const pageSize = limit ? parseInt(limit.toString()) : 10;
      
      return await this.employeeRequestService.findAll(isDeclinedUsers, pageNumber, pageSize);

    } catch (error) {
      console.error('Error in findAll():', error);
      throw error;
    }
  }
// This method retrieves all employee requests
  @Post()
  @ApiBody({ type: CreateUserRequestMappingDto })
  async requestAccess(@Body() body: any) {
// should be strongly typed
    try {
      // 1. Validate employee ID
      const employeeIdValidation = this.validationService.validateEmployeeId(body.employeeID);
      if (!employeeIdValidation.valid) {
          throw new BadRequestException(employeeIdValidation.message);
      }

      // 2. Validate employee name
      const employeeNameValidation = this.validationService.validateFullName(body.employeeName);
      if (!employeeNameValidation.valid) {
          throw new BadRequestException(employeeNameValidation.message);
      }

      // 3. Validate email
      const emailValidation = this.validationService.validateEmail(body.email);
      if (!emailValidation.valid) {
          throw new BadRequestException(emailValidation.message);
      }

      const createDto = {
        employeeId: body.employeeID,
        employeeName: body.employeeName,
        email: body.email
      };
      
      await this.employeeRequestService.createUserRequest(createDto);
// after validation create DTO and call the service to create the user request
      return {
        responseBody: {
          message: "Request submitted successfully. Await admin response",
        },
      };
    } catch (error) {
      console.error('Error in requestAccess:', error);
      throw error
    }
  }

  @UseGuards(AuthGuard,PermissionsGuard)
  @Permissions(9)
  @Patch('actions')
  // This endpoint processes the user request
  @ApiBody({ 
    schema: { 
      properties: { 
        userRequestID: { type: 'number' },
        action: { type: 'string', enum: ['approve', 'decline'] },
        roleName: { type: 'string' },
        requestStatusComment: { type: 'string' }
      },
      required: ['userRequestID', 'action'] 
    }
  })

  async processRequest(@Req() request: any,@Body() processDto: { 
    userRequestID: number; 
    action: 'approve' | 'decline';
    roleName?: string;
    requestStatusComment?: string;
  }) {
    const userID=request.user.userID;
    try {
      if (processDto.action === 'approve') {
        if (!processDto.roleName || !userID) {
          throw new HttpException(
            {
              statusCode: HttpStatus.BAD_REQUEST,
              statusMessage: "Bad Request",
              responseBody: "Role name and action taker ID are required for approval",
            },
            HttpStatus.BAD_REQUEST,
          );
        }
        
        await this.employeeRequestService.approveUserRequest(
          processDto.userRequestID,
          processDto.roleName,
          userID
        );
  
        return {
          statusMessage: "Request has been approved successfully",
        };
      } 
      else if (processDto.action === 'decline') {
        if (!processDto.requestStatusComment) {
          throw new HttpException(
            {
              statusCode: HttpStatus.BAD_REQUEST,
              statusMessage: "Bad Request",
              responseBody: "Request status comment is required for declining",
            },
            HttpStatus.BAD_REQUEST,
          );
        }
        
        await this.employeeRequestService.declineUserRequest(
          processDto.userRequestID, 
          processDto.requestStatusComment
        );
       
        return {
          responseBody: {
            message: "Request has been declined successfully.",
          },
        };
      }
      else {
        throw new HttpException(
          {
            statusCode: HttpStatus.BAD_REQUEST,
            statusMessage: "Bad Request",
            responseBody: "Invalid action. Use 'approve' or 'decline'",
          },
          HttpStatus.BAD_REQUEST,
        );
      }
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      
      throw new HttpException(
        {
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          statusMessage: "Internal Server Error",
          responseBody: error.message || "Something went wrong",
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

// Add this new endpoint to your controller
@UseGuards(AuthGuard, PermissionsGuard)
@Permissions(77)
@Get('search')
// This endpoint searches for requests based on the provided search term and fields
@ApiQuery({ name: 'term', type: String, required: true, description: 'Search term to find in requests' })
@ApiQuery({ name: 'fields', type: String, required: false, description: 'Comma-separated list of fields to search in' })
@ApiQuery({ name: 'declinedUsers', type: Boolean, required: false, description: 'Whether to search in declined requests' })
@ApiQuery({ name: 'page', type: Number, required: false, description: 'Page number' })
@ApiQuery({ name: 'limit', type: Number, required: false, description: 'Number of items per page' })

async searchRequests(
  @Req() request: any,
  @Query('term') searchTerm: string,
  @Query('fields') searchFields?: string,
  @Query('declinedUsers') declinedUsers?: string,
  @Query('page') page?: number,
  @Query('limit') limit?: number
) {
  try {
    if (!searchTerm || searchTerm.trim() === '') {
      throw new BadRequestException('Search term is required');
    }
    
    // Parse the fields to search in
    const fieldsArray = searchFields ? 
      searchFields.split(',').map(field => {
        // Map frontend field names to database column names
        switch(field.trim()) {
          case 'userRequestID': return 'pk_user_request_id';
          case 'employeeID': return 'employee_id';
          case 'employeeName': return 'employee_name';
          case 'email': return 'email';
          case 'phoneNumber': return 'phone_number';
          case 'requestStatusComment': return 'request_status_comment';
          default: return field.trim();
        }
      }) : 
      ['employee_id', 'employee_name', 'email']; // Default fields to search
      // Default fields to search in if none are provided
    
    const isDeclinedUsers = declinedUsers?.toString().toLowerCase() === 'true';
    const pageNumber = page ? parseInt(page.toString()) : 1;
    const pageSize = limit ? parseInt(limit.toString()) : 10;
    
    console.log(`Search request: term="${searchTerm}", fields=[${fieldsArray.join(', ')}], declined=${isDeclinedUsers}, page=${pageNumber}, limit=${pageSize}`);
    
    return await this.employeeRequestService.searchRequests(
      searchTerm,
      fieldsArray,
      isDeclinedUsers,
      pageNumber,
      pageSize
    );
    
  } catch (error) {
    console.error('Error in searchRequests():', error);
    throw error;
  }
}


}