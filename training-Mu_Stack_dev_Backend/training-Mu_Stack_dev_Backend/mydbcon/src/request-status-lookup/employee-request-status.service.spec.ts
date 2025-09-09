import { Test, TestingModule } from '@nestjs/testing';
import { EmployeeRequestStatusService } from './employee-request-status.service';
import { Repository } from 'typeorm';
import { RequestStatusLookup } from './entity/employee-request-status.entity';
import { getRepositoryToken } from '@nestjs/typeorm';

describe('EmployeeRequestStatusService', () => {
  let service: EmployeeRequestStatusService;
  let repository: Repository<RequestStatusLookup>;

  const mockRequestStatusRepository = {
    find: jest.fn(),
  };

  const mockRequestStatuses = [
    {
      pk_user_request_status_id: 1,
      user_request_status_text: 'Pending',
      created_by: 1,
      created_date: new Date('2023-01-01T00:00:00.000Z'),
      updated_by: null,
      updated_date: null,
      comments: null,
      createdBy: { pk_user_id: 1, name: 'John Doe' },
      updatedBy: null,
      userRequestMapping: [],
    },
    {
      pk_user_request_status_id: 2,
      user_request_status_text: 'Approved',
      created_by: 1,
      created_date: new Date('2023-01-02T00:00:00.000Z'),
      updated_by: 2,
      updated_date: new Date('2023-01-03T00:00:00.000Z'),
      comments: 'Status updated',
      createdBy: { pk_user_id: 1, name: 'John Doe' },
      updatedBy: { pk_user_id: 2, name: 'Jane Smith' },
      userRequestMapping: [],
    },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmployeeRequestStatusService,
        {
          provide: getRepositoryToken(RequestStatusLookup),
          useValue: mockRequestStatusRepository,
        },
      ],
    }).compile();

    service = module.get<EmployeeRequestStatusService>(EmployeeRequestStatusService);
    repository = module.get<Repository<RequestStatusLookup>>(getRepositoryToken(RequestStatusLookup));
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.resetAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return an array of request statuses', async () => {
      mockRequestStatusRepository.find.mockResolvedValue(mockRequestStatuses);

      const result = await service.findAll();

      expect(repository.find).toHaveBeenCalledTimes(1);
      expect(repository.find).toHaveBeenCalledWith();
      expect(result).toEqual(mockRequestStatuses);
      expect(result.length).toBe(2);
      expect(result[0]).toEqual(mockRequestStatuses[0]);
      expect(result[1]).toEqual(mockRequestStatuses[1]);
    });

    it('should return an empty array if no request statuses exist', async () => {
      mockRequestStatusRepository.find.mockResolvedValue([]);

      const result = await service.findAll();

      expect(repository.find).toHaveBeenCalledTimes(1);
      expect(repository.find).toHaveBeenCalledWith();
      expect(result).toEqual([]);
    });

    it('should throw an error if the repository fails', async () => {
      const error = new Error('Database error');
      mockRequestStatusRepository.find.mockRejectedValue(error);

      await expect(service.findAll()).rejects.toThrow('Database error');
      expect(repository.find).toHaveBeenCalledTimes(1);
      expect(repository.find).toHaveBeenCalledWith();
    });
  });
});