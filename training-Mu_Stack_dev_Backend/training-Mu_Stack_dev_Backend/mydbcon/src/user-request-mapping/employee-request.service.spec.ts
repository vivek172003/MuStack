import { Test, TestingModule } from '@nestjs/testing';
import { EmployeeRequestService } from './employee-request.service';
import { Repository } from 'typeorm';
import { UserRequestMapping } from './entity/employee-request.entity';
import { RequestStatusLookup } from '../request-status-lookup/entity/employee-request-status.entity';
import { RolesLookup } from '../roles-lookup/entity/roles.entity';
import { UserRoleMapping } from '../user-role-mapping/entity/employee-role.entity';
import { UserDetails } from '../user-details/entity/employee.entity';
import { getRepositoryToken } from '@nestjs/typeorm';
import { InternalServerErrorException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

jest.mock('bcrypt');

describe('EmployeeRequestService', () => {
  let service: EmployeeRequestService;
  let userRequestMappingRepository: Repository<UserRequestMapping>;
  let requestStatusLookupRepository: Repository<RequestStatusLookup>;
  let rolesLookupRepository: Repository<RolesLookup>;
  let userRoleMappingRepository: Repository<UserRoleMapping>;
  let userDetailsRepository: Repository<UserDetails>;

  const mockUserRequestMappingRepository = {
    create: jest.fn(),
    save: jest.fn(),
    count: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockRequestStatusLookupRepository = {
    findOne: jest.fn(),
  };

  const mockRolesLookupRepository = {
    findOne: jest.fn(),
  };

  const mockUserRoleMappingRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockUserDetailsRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmployeeRequestService,
        {
          provide: getRepositoryToken(UserRequestMapping),
          useValue: mockUserRequestMappingRepository,
        },
        {
          provide: getRepositoryToken(RequestStatusLookup),
          useValue: mockRequestStatusLookupRepository,
        },
        {
          provide: getRepositoryToken(RolesLookup),
          useValue: mockRolesLookupRepository,
        },
        {
          provide: getRepositoryToken(UserRoleMapping),
          useValue: mockUserRoleMappingRepository,
        },
        {
          provide: getRepositoryToken(UserDetails),
          useValue: mockUserDetailsRepository,
        },
      ],
    }).compile();

    service = module.get<EmployeeRequestService>(EmployeeRequestService);
    userRequestMappingRepository = module.get<Repository<UserRequestMapping>>(
      getRepositoryToken(UserRequestMapping),
    );
    requestStatusLookupRepository = module.get<Repository<RequestStatusLookup>>(
      getRepositoryToken(RequestStatusLookup),
    );
    rolesLookupRepository = module.get<Repository<RolesLookup>>(
      getRepositoryToken(RolesLookup),
    );
    userRoleMappingRepository = module.get<Repository<UserRoleMapping>>(
      getRepositoryToken(UserRoleMapping),
    );
    userDetailsRepository = module.get<Repository<UserDetails>>(
      getRepositoryToken(UserDetails),
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createUserRequest', () => {
    const createDto = {
      employeeId: '1234',
      employeeName: 'John Doe',
      email: 'john.doe@mu-sigma.com',
      phoneNumber: '1234567890',
    };

    it('should create a user request successfully', async () => {
      const entity = { ...createDto, employee_id: createDto.employeeId, employee_name: createDto.employeeName };
      mockUserRequestMappingRepository.create.mockReturnValue(entity);
      mockUserRequestMappingRepository.save.mockResolvedValue(entity);

      const result = await service.createUserRequest(createDto);

      expect(mockUserRequestMappingRepository.create).toHaveBeenCalledWith({
        employee_id: '1234',
        employee_name: 'John Doe',
        email: 'john.doe@mu-sigma.com',
        phone_number: '1234567890',
        fk_user_request_status_id: undefined,
        request_status_comment: undefined,
        fk_action_taker_id: undefined,
        updated_by: undefined,
      });
      expect(mockUserRequestMappingRepository.save).toHaveBeenCalledWith(entity);
      expect(result).toEqual(entity);
    });

    it('should handle null phoneNumber', async () => {
      const dto = { ...createDto, phoneNumber: undefined };
      const entity = {
        employee_id: '1234',
        employee_name: 'John Doe',
        email: 'john.doe@mu-sigma.com',
        phone_number: null,
      };
      mockUserRequestMappingRepository.create.mockReturnValue(entity);
      mockUserRequestMappingRepository.save.mockResolvedValue(entity);

      await service.createUserRequest(dto);

      expect(mockUserRequestMappingRepository.create).toHaveBeenCalledWith({
        employee_id: '1234',
        employee_name: 'John Doe',
        email: 'john.doe@mu-sigma.com',
        phone_number: null,
        fk_user_request_status_id: undefined,
        request_status_comment: undefined,
        fk_action_taker_id: undefined,
        updated_by: undefined,
      });
    });

    it('should throw error for missing email', async () => {
      const invalidDto = { ...createDto, email: undefined };

      await expect(service.createUserRequest(invalidDto)).rejects.toThrow(
        new InternalServerErrorException('Failed to create user request: Email is required'),
      );
    });

    it('should handle repository errors', async () => {
      mockUserRequestMappingRepository.create.mockReturnValue(createDto);
      mockUserRequestMappingRepository.save.mockRejectedValue(new Error('DB error'));

      await expect(service.createUserRequest(createDto)).rejects.toThrow(
        new InternalServerErrorException('Failed to create user request: DB error'),
      );
    });
  });

  describe('findAll', () => {
    it('should return paginated user requests', async () => {
      const records = [
        {
          pk_user_request_id: 1,
          employee_id: '1234',
          employee_name: 'John Doe',
          email: 'john.doe@mu-sigma.com',
          phone_number: '1234567890',
          created_date: new Date(),
          fk_user_request_status_id: 1,
          request_status_comment: null,
          fk_action_taker_id: null,
        },
      ];
      mockUserRequestMappingRepository.count.mockResolvedValue(1);
      mockUserRequestMappingRepository.find.mockResolvedValue(records);

      const result = await service.findAll(false, 1, 10);

      expect(mockUserRequestMappingRepository.count).toHaveBeenCalledWith({
        where: { fk_user_request_status_id: 1 },
      });
      expect(mockUserRequestMappingRepository.find).toHaveBeenCalledWith({
        where: { fk_user_request_status_id: 1 },
        skip: 0,
        take: 10,
        order: { created_date: 'DESC' },
      });
      expect(result).toEqual({
        items: [
          {
            userRequestID: 1,
            employeeID: '1234',
            employeeName: 'John Doe',
            email: 'john.doe@mu-sigma.com',
            phoneNumber: '1234567890',
            createdDate: records[0].created_date,
            userRequestStatusID: 1,
            requestStatusComment: null,
            actionTakerID: null,
          },
        ],
        meta: {
          totalItems: 1,
          itemCount: 1,
          itemsPerPage: 10,
          totalPages: 1,
          currentPage: 1,
        },
      });
    });

    it('should filter declined requests', async () => {
      mockUserRequestMappingRepository.count.mockResolvedValue(0);
      mockUserRequestMappingRepository.find.mockResolvedValue([]);

      await service.findAll(true, 1, 10);

      expect(mockUserRequestMappingRepository.count).toHaveBeenCalledWith({
        where: { fk_user_request_status_id: 2 },
      });
      expect(mockUserRequestMappingRepository.find).toHaveBeenCalledWith({
        where: { fk_user_request_status_id: 2 },
        skip: 0,
        take: 10,
        order: { created_date: 'DESC' },
      });
    });

    it('should handle repository errors', async () => {
      mockUserRequestMappingRepository.count.mockRejectedValue(new Error('DB error'));

      await expect(service.findAll()).rejects.toThrow(
        new InternalServerErrorException('Failed to fetch user requests'),
      );
    });
  });

  describe('declineUserRequest', () => {
    it('should decline a user request successfully', async () => {
      const status = { pk_user_request_status_id: 2, user_request_status_text: 'rejected' };
      const request = { pk_user_request_id: 1, fk_user_request_status_id: 1 };
      mockRequestStatusLookupRepository.findOne.mockResolvedValue(status);
      mockUserRequestMappingRepository.findOne.mockResolvedValue(request);
      mockUserRequestMappingRepository.save.mockResolvedValue({
        ...request,
        fk_user_request_status_id: 2,
        request_status_comment: 'Declined',
      });

      const result = await service.declineUserRequest(1, 'Declined');

      expect(mockRequestStatusLookupRepository.findOne).toHaveBeenCalledWith({
        where: { user_request_status_text: 'rejected' },
      });
      expect(mockUserRequestMappingRepository.findOne).toHaveBeenCalledWith({
        where: { pk_user_request_id: 1 },
      });
      expect(mockUserRequestMappingRepository.save).toHaveBeenCalledWith({
        ...request,
        fk_user_request_status_id: 2,
        request_status_comment: 'Declined',
      });
      expect(result).toEqual({
        ...request,
        fk_user_request_status_id: 2,
        request_status_comment: 'Declined',
      });
    });

    it('should throw NotFoundException for missing rejected status', async () => {
      mockRequestStatusLookupRepository.findOne.mockResolvedValue(null);

      await expect(service.declineUserRequest(1, 'Declined')).rejects.toThrow(
        new NotFoundException("Request status 'rejected' not found in lookup table"),
      );
    });

    it('should throw NotFoundException for missing user request', async () => {
      mockRequestStatusLookupRepository.findOne.mockResolvedValue({
        pk_user_request_status_id: 2,
        user_request_status_text: 'rejected',
      });
      mockUserRequestMappingRepository.findOne.mockResolvedValue(null);

      await expect(service.declineUserRequest(1, 'Declined')).rejects.toThrow(
        new NotFoundException('User Request with ID 1 not found'),
      );
    });

    it('should handle repository errors', async () => {
      mockRequestStatusLookupRepository.findOne.mockRejectedValue(new Error('DB error'));

      await expect(service.declineUserRequest(1, 'Declined')).rejects.toThrow(new Error('DB error'));
    });
  });

  describe('approveUserRequest', () => {
    it('should approve a user request successfully', async () => {
      const status = { pk_user_request_status_id: 1, user_request_status_text: 'accepted' };
      const request = {
        pk_user_request_id: 1,
        employee_id: '1234',
        employee_name: 'John Doe',
        email: 'john.doe@mu-sigma.com',
        fk_user_request_status_id: 1,
      };
      const role = { pk_role_id: 1, role_name: 'Admin' };
      const user = { pk_user_id: 1, employee_id: '1234' };
      const userRole = { fk_user_id: 1, fk_role_id: 1 };

      mockRequestStatusLookupRepository.findOne.mockResolvedValue(status);
      mockUserRequestMappingRepository.findOne.mockResolvedValue(request);
      mockRolesLookupRepository.findOne.mockResolvedValue(role);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashedPassword');
      mockUserDetailsRepository.create.mockReturnValue(user);
      mockUserDetailsRepository.save.mockResolvedValue(user);
      mockUserRoleMappingRepository.create.mockReturnValue(userRole);
      mockUserRoleMappingRepository.save.mockResolvedValue(userRole);
      mockUserRequestMappingRepository.save.mockResolvedValue({
        ...request,
        fk_user_request_status_id: 1,
        fk_action_taker_id: 1,
      });

      const result = await service.approveUserRequest(1, 'Admin', 1);

      expect(mockRequestStatusLookupRepository.findOne).toHaveBeenCalledWith({
        where: { user_request_status_text: 'accepted' },
      });
      expect(mockUserRequestMappingRepository.findOne).toHaveBeenCalledWith({
        where: { pk_user_request_id: 1 },
      });
      expect(mockRolesLookupRepository.findOne).toHaveBeenCalledWith({
        where: { role_name: 'Admin' },
      });
      expect(bcrypt.hash).toHaveBeenCalledWith('Musigma@10', 10);
      expect(mockUserDetailsRepository.create).toHaveBeenCalledWith({
        employee_id: '1234',
        employee_name: 'John Doe',
        email: 'john.doe@mu-sigma.com',
        password: 'hashedPassword',
        created_by: 1,
      });
      expect(mockUserDetailsRepository.save).toHaveBeenCalledWith(user);
      expect(mockUserRoleMappingRepository.create).toHaveBeenCalledWith({
        fk_user_id: 1,
        fk_role_id: 1,
        created_by: 1,
      });
      expect(mockUserRoleMappingRepository.save).toHaveBeenCalledWith(userRole);
      expect(mockUserRequestMappingRepository.save).toHaveBeenCalledWith({
        ...request,
        fk_user_request_status_id: 1,
        fk_action_taker_id: 1,
      });
      expect(result).toEqual({
        ...request,
        fk_user_request_status_id: 1,
        fk_action_taker_id: 1,
      });
    });

    it('should throw NotFoundException for missing accepted status', async () => {
      mockRequestStatusLookupRepository.findOne.mockResolvedValue(null);

      await expect(service.approveUserRequest(1, 'Admin', 1)).rejects.toThrow(
        new NotFoundException("Request status 'accepted' not found in lookup table"),
      );
    });

    it('should throw NotFoundException for missing user request', async () => {
      mockRequestStatusLookupRepository.findOne.mockResolvedValue({
        pk_user_request_status_id: 1,
        user_request_status_text: 'accepted',
      });
      mockUserRequestMappingRepository.findOne.mockResolvedValue(null);

      await expect(service.approveUserRequest(1, 'Admin', 1)).rejects.toThrow(
        new NotFoundException('User Request with ID 1 not found'),
      );
    });

    it('should throw NotFoundException for missing role', async () => {
      mockRequestStatusLookupRepository.findOne.mockResolvedValue({
        pk_user_request_status_id: 1,
        user_request_status_text: 'accepted',
      });
      mockUserRequestMappingRepository.findOne.mockResolvedValue({
        pk_user_request_id: 1,
      });
      mockRolesLookupRepository.findOne.mockResolvedValue(null);

      await expect(service.approveUserRequest(1, 'Admin', 1)).rejects.toThrow(
        new NotFoundException("Role 'Admin' not found in role lookup table"),
      );
    });

    it('should handle repository errors', async () => {
      mockRequestStatusLookupRepository.findOne.mockRejectedValue(new Error('DB error'));

      await expect(service.approveUserRequest(1, 'Admin', 1)).rejects.toThrow(new Error('DB error'));
    });
  });

  describe('searchRequests', () => {
    const mockQueryBuilder = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getCount: jest.fn(),
      getMany: jest.fn(),
    };

    beforeEach(() => {
      mockUserRequestMappingRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
    });

    it('should search requests successfully with default fields', async () => {
      const records = [
        {
          pk_user_request_id: 1,
          employee_id: '1234',
          employee_name: 'John Doe',
          email: 'john.doe@mu-sigma.com',
          phone_number: '1234567890',
          created_date: new Date(),
          fk_user_request_status_id: 1,
          request_status_comment: null,
          fk_action_taker_id: null,
        },
      ];
      mockQueryBuilder.getCount.mockResolvedValue(1);
      mockQueryBuilder.getMany.mockResolvedValue(records);

      const result = await service.searchRequests('test', undefined, false, 1, 10);

      expect(mockUserRequestMappingRepository.createQueryBuilder).toHaveBeenCalledWith('urm');
      expect(mockQueryBuilder.where).toHaveBeenCalledWith('urm.fk_user_request_status_id = :statusId', { statusId: 1 });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('CAST(urm.employee_id AS TEXT) ILIKE :searchTerm0', { searchTerm0: '%test%' });
      expect(mockQueryBuilder.orWhere).toHaveBeenCalledWith('CAST(urm.employee_name AS TEXT) ILIKE :searchTerm1', { searchTerm1: '%test%' });
      expect(mockQueryBuilder.orWhere).toHaveBeenCalledWith('CAST(urm.email AS TEXT) ILIKE :searchTerm2', { searchTerm2: '%test%' });
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('urm.created_date', 'DESC');
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(0);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);
      expect(result).toEqual({
        items: [
          {
            userRequestID: 1,
            employeeID: '1234',
            employeeName: 'John Doe',
            email: 'john.doe@mu-sigma.com',
            phoneNumber: '1234567890',
            createdDate: records[0].created_date,
            userRequestStatusID: 1,
            requestStatusComment: null,
            actionTakerID: null,
          },
        ],
        meta: {
          totalItems: 1,
          itemCount: 1,
          itemsPerPage: 10,
          totalPages: 1,
          currentPage: 1,
          searchTerm: 'test',
        },
      });
    });

    it('should search declined requests with custom fields', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockQueryBuilder.getMany.mockResolvedValue([]);

      await service.searchRequests('test', ['pk_user_request_id', 'employee_id'], true, 1, 10);

      expect(mockQueryBuilder.where).toHaveBeenCalledWith('urm.fk_user_request_status_id = :statusId', { statusId: 2 });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('CAST(urm.pk_user_request_id AS TEXT) ILIKE :searchTerm0', { searchTerm0: '%test%' });
      expect(mockQueryBuilder.orWhere).toHaveBeenCalledWith('CAST(urm.employee_id AS TEXT) ILIKE :searchTerm1', { searchTerm1: '%test%' });
    });

    it('should handle empty search term gracefully', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockQueryBuilder.getMany.mockResolvedValue([]);

      const result = await service.searchRequests('', undefined, false, 1, 10);

      expect(mockQueryBuilder.where).toHaveBeenCalledWith('urm.fk_user_request_status_id = :statusId', { statusId: 1 });
      expect(mockQueryBuilder.andWhere).not.toHaveBeenCalled();
      expect(mockQueryBuilder.orWhere).not.toHaveBeenCalled();
      expect(result.meta.searchTerm).toBe('');
    });

    it('should handle repository errors', async () => {
      mockQueryBuilder.getCount.mockRejectedValue(new Error('DB error'));

      await expect(service.searchRequests('test')).rejects.toThrow(
        new InternalServerErrorException('Failed to search user requests: DB error'),
      );
    });
  });
});