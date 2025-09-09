import { Test, TestingModule } from '@nestjs/testing';
import { UserFlashcardDetailsService } from './user-flashcard-details.service';
import { Repository } from 'typeorm';
import { UserFlashcardDetails } from './entity/user-flashcard-details.entity';
import { Question } from '../questions/entity/questions.entity';
import { Options } from '../question-options/entity/options.entity';
import { TopicCourseMapping } from '../topic_course_mapping/entity/topic_course_mapping.entity';
import { UserCourseMapping } from '../user-course-mapping/entity/employee-course.entity';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, ForbiddenException, InternalServerErrorException, NotFoundException } from '@nestjs/common';

describe('UserFlashcardDetailsService', () => {
  let service: UserFlashcardDetailsService;
  let userFlashcardDetailsRepository: Repository<UserFlashcardDetails>;
  let questionRepository: Repository<Question>;
  let optionsRepository: Repository<Options>;
  let topicCourseMappingRepository: Repository<TopicCourseMapping>;
  let userCourseMappingRepository: Repository<UserCourseMapping>;

  // Mock repositories
  const mockUserFlashcardDetailsRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockQuestionRepository = {
    createQueryBuilder: jest.fn(),
  };

  const mockOptionsRepository = {
    find: jest.fn(),
  };

  const mockTopicCourseMappingRepository = {
    findOne: jest.fn(),
    query: jest.fn(),
  };

  const mockUserCourseMappingRepository = {
    createQueryBuilder: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserFlashcardDetailsService,
        {
          provide: getRepositoryToken(UserFlashcardDetails),
          useValue: mockUserFlashcardDetailsRepository,
        },
        {
          provide: getRepositoryToken(Question),
          useValue: mockQuestionRepository,
        },
        {
          provide: getRepositoryToken(Options),
          useValue: mockOptionsRepository,
        },
        {
          provide: getRepositoryToken(TopicCourseMapping),
          useValue: mockTopicCourseMappingRepository,
        },
        {
          provide: getRepositoryToken(UserCourseMapping),
          useValue: mockUserCourseMappingRepository,
        },
      ],
    }).compile();

    service = module.get<UserFlashcardDetailsService>(UserFlashcardDetailsService);
    userFlashcardDetailsRepository = module.get<Repository<UserFlashcardDetails>>(getRepositoryToken(UserFlashcardDetails));
    questionRepository = module.get<Repository<Question>>(getRepositoryToken(Question));
    optionsRepository = module.get<Repository<Options>>(getRepositoryToken(Options));
    topicCourseMappingRepository = module.get<Repository<TopicCourseMapping>>(getRepositoryToken(TopicCourseMapping));
    userCourseMappingRepository = module.get<Repository<UserCourseMapping>>(getRepositoryToken(UserCourseMapping));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getFlashcardsByTopicAndUser', () => {
    const topicID = 1;
    const userID = 1;
    const courseID = 101;

    it('should return flashcards successfully', async () => {
      // Mock user exists
      mockUserCourseMappingRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ fk_user_id: userID }),
      });

      // Mock user enrollment
      mockTopicCourseMappingRepository.query.mockResolvedValue([{ fk_user_id: userID, fk_course_id: courseID }]);

      // Mock topic-course mapping
      mockTopicCourseMappingRepository.findOne.mockResolvedValue({ fk_topic_id: topicID, fk_course_id: courseID });

      // Mock questions
      const mockQuestions = [
        {
          questionid: 1,
          questiontext: 'What is 2+2?',
          answerid: 1,
          answertext: '4',
        },
      ];
      mockQuestionRepository.createQueryBuilder.mockReturnValue({
        innerJoin: jest.fn().mockReturnThis(),
        leftJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue(mockQuestions),
      });

      // Mock options
      mockOptionsRepository.find.mockResolvedValue([
        { pk_option_id: 1, option_content: '4', is_correct: true },
        { pk_option_id: 2, option_content: '5', is_correct: false },
      ]);

      // Mock user flashcard
      mockUserFlashcardDetailsRepository.findOne.mockResolvedValue(null);

      const result = await service.getFlashcardsByTopicAndUser(topicID, userID, courseID);

      expect(result).toEqual({
        statusMessage: 'Success',
        responseBody: [
          {
            questionID: 1,
            questionText: 'What is 2+2?',
            answerID: 1,
            answerText: '4',
            flashcardStatus: false,
          },
        ],
      });
      expect(userCourseMappingRepository.createQueryBuilder).toHaveBeenCalled();
      expect(topicCourseMappingRepository.query).toHaveBeenCalled();
      expect(topicCourseMappingRepository.findOne).toHaveBeenCalledWith({
        where: { fk_topic_id: topicID, fk_course_id: courseID },
      });
      expect(questionRepository.createQueryBuilder).toHaveBeenCalled();
      expect(optionsRepository.find).toHaveBeenCalled();
      expect(userFlashcardDetailsRepository.findOne).toHaveBeenCalled();
    });

    it('should throw BadRequestException for missing topicID', async () => {
      await expect(service.getFlashcardsByTopicAndUser(0, userID, courseID)).rejects.toThrow(
        new BadRequestException({ statusMessage: 'Bad Request' }),
      );
      expect(userCourseMappingRepository.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException for missing userID', async () => {
      await expect(service.getFlashcardsByTopicAndUser(topicID, 0, courseID)).rejects.toThrow(
        new BadRequestException({ statusMessage: 'Bad Request' }),
      );
      expect(userCourseMappingRepository.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException for missing courseID', async () => {
      await expect(service.getFlashcardsByTopicAndUser(topicID, userID, 0)).rejects.toThrow(
        new BadRequestException({ statusMessage: 'Bad Request' }),
      );
      expect(userCourseMappingRepository.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException if user does not exist', async () => {
      mockUserCourseMappingRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      });

      await expect(service.getFlashcardsByTopicAndUser(topicID, userID, courseID)).rejects.toThrow(
        new NotFoundException({ statusMessage: 'Not Found' }),
      );
      expect(userCourseMappingRepository.createQueryBuilder).toHaveBeenCalled();
      expect(topicCourseMappingRepository.query).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException if user is not enrolled', async () => {
      mockUserCourseMappingRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ fk_user_id: userID }),
      });
      mockTopicCourseMappingRepository.query.mockResolvedValue([]);

      await expect(service.getFlashcardsByTopicAndUser(topicID, userID, courseID)).rejects.toThrow(
        new ForbiddenException({ statusMessage: 'Forbidden' }),
      );
      expect(userCourseMappingRepository.createQueryBuilder).toHaveBeenCalled();
      expect(topicCourseMappingRepository.query).toHaveBeenCalled();
    });

    it('should throw NotFoundException if topic-course mapping does not exist', async () => {
      mockUserCourseMappingRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ fk_user_id: userID }),
      });
      mockTopicCourseMappingRepository.query.mockResolvedValue([{ fk_user_id: userID, fk_course_id: courseID }]);
      mockTopicCourseMappingRepository.findOne.mockResolvedValue(null);

      await expect(service.getFlashcardsByTopicAndUser(topicID, userID, courseID)).rejects.toThrow(
        new NotFoundException({ statusMessage: 'Not Found' }),
      );
      expect(topicCourseMappingRepository.findOne).toHaveBeenCalled();
    });

    it('should return empty response if no questions are found', async () => {
      mockUserCourseMappingRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ fk_user_id: userID }),
      });
      mockTopicCourseMappingRepository.query.mockResolvedValue([{ fk_user_id: userID, fk_course_id: courseID }]);
      mockTopicCourseMappingRepository.findOne.mockResolvedValue({ fk_topic_id: topicID, fk_course_id: courseID });
      mockQuestionRepository.createQueryBuilder.mockReturnValue({
        innerJoin: jest.fn().mockReturnThis(),
        leftJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([]),
      });

      const result = await service.getFlashcardsByTopicAndUser(topicID, userID, courseID);

      expect(result).toEqual({
        statusMessage: 'No questions are found for this topic',
        responseBody: [],
      });
      expect(questionRepository.createQueryBuilder).toHaveBeenCalled();
      expect(optionsRepository.find).not.toHaveBeenCalled();
    });

    it('should handle flashcard status correctly when user flashcard exists', async () => {
      mockUserCourseMappingRepository.createQueryBuilder.mockReturnValue({
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ fk_user_id: userID }),
      });
      mockTopicCourseMappingRepository.query.mockResolvedValue([{ fk_user_id: userID, fk_course_id: courseID }]);
      mockTopicCourseMappingRepository.findOne.mockResolvedValue({ fk_topic_id: topicID, fk_course_id: courseID });
      mockQuestionRepository.createQueryBuilder.mockReturnValue({
        innerJoin: jest.fn().mockReturnThis(),
        leftJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([{ questionid: 1, questiontext: 'What is 2+2?' }]),
      });
      mockOptionsRepository.find.mockResolvedValue([]);
      mockUserFlashcardDetailsRepository.findOne.mockResolvedValue({ fk_question_id: 1, flashcard_status: true });

      const result = await service.getFlashcardsByTopicAndUser(topicID, userID, courseID);

      expect(result.responseBody[0].flashcardStatus).toBe(true);
      expect(userFlashcardDetailsRepository.findOne).toHaveBeenCalled();
    });
  });

  describe('updateFlashcardStatus', () => {
    const userID = 1;
    const questionID = 1;
    const flashcardStatus = true;

    it('should create a new flashcard entry if none exists', async () => {
      const mockFlashcard = { fk_user_id: userID, fk_question_id: questionID, flashcard_status: flashcardStatus, created_by: userID };
      mockUserFlashcardDetailsRepository.findOne.mockResolvedValue(null);
      mockUserFlashcardDetailsRepository.create.mockReturnValue(mockFlashcard);
      mockUserFlashcardDetailsRepository.save.mockResolvedValue(mockFlashcard);

      const result = await service.updateFlashcardStatus(userID, questionID, flashcardStatus);

      expect(result).toEqual({ statusMessage: 'Flashcard status updated successfully.' });
      expect(userFlashcardDetailsRepository.findOne).toHaveBeenCalledWith({
        where: { fk_user_id: userID, fk_question_id: questionID },
      });
      expect(userFlashcardDetailsRepository.create).toHaveBeenCalledWith({
        fk_user_id: userID,
        fk_question_id: questionID,
        flashcard_status: flashcardStatus,
        created_by: userID,
      });
      expect(userFlashcardDetailsRepository.save).toHaveBeenCalledWith(mockFlashcard);
    });

    it('should update an existing flashcard entry', async () => {
      const mockFlashcard = { fk_user_id: userID, fk_question_id: questionID, flashcard_status: false, created_by: userID };
      mockUserFlashcardDetailsRepository.findOne.mockResolvedValue(mockFlashcard);
      mockUserFlashcardDetailsRepository.save.mockResolvedValue({ ...mockFlashcard, flashcard_status: flashcardStatus });

      const result = await service.updateFlashcardStatus(userID, questionID, flashcardStatus);

      expect(result).toEqual({ statusMessage: 'Flashcard status updated successfully.' });
      expect(userFlashcardDetailsRepository.findOne).toHaveBeenCalled();
      expect(userFlashcardDetailsRepository.create).not.toHaveBeenCalled();
      expect(userFlashcardDetailsRepository.save).toHaveBeenCalledWith({ ...mockFlashcard, flashcard_status: flashcardStatus });
    });

    it('should throw InternalServerErrorException on save failure', async () => {
      mockUserFlashcardDetailsRepository.findOne.mockResolvedValue(null);
      mockUserFlashcardDetailsRepository.create.mockReturnValue({});
      mockUserFlashcardDetailsRepository.save.mockRejectedValue(new Error('Database error'));

      await expect(service.updateFlashcardStatus(userID, questionID, flashcardStatus)).rejects.toThrow(
        new InternalServerErrorException({ statusMessage: 'Database error' }),
      );
      expect(userFlashcardDetailsRepository.save).toHaveBeenCalled();
    });
  });
});