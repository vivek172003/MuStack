import { BadRequestException, ForbiddenException, Injectable, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { QuizAttempt } from './entity/quiz-attempt-details.entity';
import { UserCourseMapping } from 'src/user-course-mapping/entity/employee-course.entity';
import { Question } from 'src/questions/entity/questions.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { UserNotificationService } from 'src/user-notification-mapping/user-notification.service';

@Injectable()
export class QuizAttemptService {
  constructor(
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>,

    @InjectRepository(UserDetails)
    private readonly userRepository: Repository<UserDetails>,

    @InjectRepository(UserCourseMapping)
    private readonly userCourseMappingRepository: Repository<UserCourseMapping>,

    @InjectRepository(QuizAttempt)
    private readonly quizAttemptRepository: Repository<QuizAttempt>,

    private readonly userNotificationService: UserNotificationService
  ) {}

  async getFinalQuizQuestions(userId: number, courseId: number) {
    // Step 1: Validate if the user exists
    const userExists = await this.userRepository
      .createQueryBuilder('user')
      .where('user.pk_user_id = :userId', { userId })
      .getOne();

    if (!userExists) {
      throw new NotFoundException({
        statusMessage: 'User not found',
      });
    }
    // Step 2: Check if the user is enrolled in the course
    const isEnrolled = await this.userCourseMappingRepository
      .createQueryBuilder('userCourse')
      .where('userCourse.fk_user_id = :userId', { userId })
      .andWhere('userCourse.fk_course_id = :courseId', { courseId })
      .getOne();

    if (!isEnrolled) {
      throw new ForbiddenException({
        statusMessage: 'User is not enrolled in this course',
      });
    }
    const rawResults = await this.questionRepository
      .createQueryBuilder('question')
      .innerJoin('question.topicCourseMapping', 'topicCourse')
      .innerJoinAndSelect('question.options', 'option')
      .innerJoin('question.questionTypeMapping', 'questionTypeMapping')
      .innerJoin('questionTypeMapping.questionType', 'questionType')
      .where('topicCourse.fk_course_id = :courseId', { courseId })
      .andWhere('questionType.question_type_description = :typeName', { typeName: 'Quiz Question' })
      .andWhere('question.is_active = :isActive', { isActive: true })
      .select([
        'question.pk_question_id AS question_id',
        'question.question_text AS question_text',
        'option.pk_option_id AS option_id',
        'option.option_content AS option_text',
      ])
      .orderBy('question.pk_question_id', 'ASC')
      .getRawMany();
    if (!rawResults || rawResults.length === 0) {
      return {
        statusMessage: 'Expectation Failed',
      };
    }

    const questionsMap = new Map<number, any>();

    rawResults.forEach((row) => {
      if (!questionsMap.has(row.question_id)) {
        questionsMap.set(row.question_id, {
          questionID: row.question_id,
          questionText: row.question_text,
          options: [],
        });
      }

      questionsMap.get(row.question_id).options.push({
        optionID: row.option_id,
        optionText: row.option_text,
      });
    });
    return {
      statusMessage: 'Success',
      questions: Array.from(questionsMap.values()),
    };
  }

  async getQuestionCountForCourse(courseID: number): Promise<number> {
    return await this.questionRepository
      .createQueryBuilder('q3')
      .innerJoin('question_type_mapping', 'q2', 'q3.pk_question_id = q2.fk_question_id')
      .innerJoin('question_type_lookup', 'q1', 'q1.pk_question_type_id = q2.fk_question_type_id')
      .innerJoin('topic_course_mapping', 'mapping', 'q3.fk_topic_course_mapping_id = mapping.pk_topic_course_mapping_id')
      .where('mapping.fk_course_id = :courseID', { courseID })
      .andWhere('q2.fk_question_type_id = :type', { type: 2 })
      .getCount();
  }
  

  async submitFinalQuizAttempt(userID, data) {
    const { courseID, attemptSnapshot } = data;

    if (!userID || !courseID) {
      throw new BadRequestException({
        statusMessage: 'Bad Request',
      });
    }

    // Verify User-Course Mapping Exists
    const userCourseMapping = await this.userCourseMappingRepository.findOne({
      where: { fk_user_id: userID, fk_course_id: courseID },
      relations: ['userDetails', 'course'],
    });

    if (!userCourseMapping) {
      throw new NotFoundException({
        statusMessage: 'User is not mapped to this course.',
      });
    }

    // Extract user-selected options from attempt_snapshot
    const userAnswers = attemptSnapshot.reduce((acc, attempt) => {
      acc[attempt.questionID] = attempt.selectedOptionID;
      return acc;
    }, {});

    // Fetch correct answers & selected option details
    const questions = await this.questionRepository
      .createQueryBuilder('question')
      .innerJoin('question.topicCourseMapping', 'topicCourse')
      .innerJoin('question.questionTypeMapping', 'questionTypeMapping')
      .innerJoin('questionTypeMapping.questionType', 'questionType')
      .innerJoin('question.options', 'correctOption', 'correctOption.is_correct = true')
      .leftJoin('question.options', 'selectedOption', 'selectedOption.pk_option_id = ANY(:userAnswers)', {
        userAnswers: Object.values(userAnswers),
      })
      .where('topicCourse.fk_course_id = :courseId', { courseId: userCourseMapping.fk_course_id })
      .andWhere('questionType.question_type_description = :typeName', { typeName: 'Quiz Question' })
      .select([
        'question.pk_question_id AS "questionID"',
        'question.question_text AS "questionText"',
        'correctOption.pk_option_id AS "correctOptionID"',
        'correctOption.option_content AS "correctOptionContent"',
        'selectedOption.pk_option_id AS "selectedOptionID"',
        'selectedOption.option_content AS "selectedOptionContent"',
        'selectedOption.option_explanation AS "selectedOptionExplanation"',
      ])
      .getRawMany();

    // Extract question IDs for fetching all options
    const questionIDs = questions.map((q) => q.questionID);

    // Fetch all options for each question
    const allOptions = await this.questionRepository.query(
      `SELECT q.pk_question_id AS "questionID", 
      qo.pk_option_id AS "optionId", 
      qo.option_content AS "optionContent" 
      FROM mustack.questions q INNER JOIN mustack.question_options qo
      ON q.pk_question_id = qo.fk_question_id 
      WHERE q.pk_question_id = ANY($1);`,
      [questionIDs]
    );
    // Organize options by question
    const optionsMap = allOptions.reduce((acc, opt) => {
      if (!acc[opt.questionID]) acc[opt.questionID] = [];
      acc[opt.questionID].push({
        optionId: opt.optionId,
        optionContent: opt.optionContent,
      });
      return acc;
    }, {});

    // Calculate marks
    let marksObtained = 0;
    const totalMarks = questions.length;

    // Format response
    const formattedAttemptSnapshot = questions.map((question) => {
      const isCorrect = question.selectedOptionID === question.correctOptionID;
      if (isCorrect) marksObtained++;

      return {
        questionID: question.questionID,
        questionText: question.questionText,
        options: optionsMap[question.questionID] || [],
        selectedOptionID: question.selectedOptionID || null,
        selectedOptionExplanation: question.selectedOptionExplanation || 'No explanation provided.',
        correctOptionID: question.correctOptionID,
      };
    });

    // Create a new quiz attempt entry
    const newQuizAttempt = this.quizAttemptRepository.create({
      fk_user_course_map_id: userCourseMapping.pk_user_course_map_id,
      attempt_snapshot: JSON.stringify(formattedAttemptSnapshot),
      marks_obtained: marksObtained,
      total_marks: totalMarks,
      created_by: userID,
      created_date: new Date(),
    });
    console.log(newQuizAttempt);

    // Save quiz attempt details
    const savedQuizAttempt = await this.quizAttemptRepository.save(newQuizAttempt);

    let courseName = '';
    if (userCourseMapping?.course) {
      courseName = userCourseMapping.course.course_title;
    } else {
      courseName = 'Unknown Course';
    }

    let notificationId : number;

    try {
      const result = await this.userNotificationService.createQuizResultNotification(
        userID,
        courseID,
        savedQuizAttempt.marks_obtained,
        savedQuizAttempt.total_marks,
        courseName
      );
      notificationId = result.responseBody.notificationId;
    } catch (error) {
      console.error('Error sending quiz result notification:', error);
      throw new InternalServerErrorException(error.message);
    }
    return {
      statusMessage: 'Final quiz submitted successfully',
      responseBody: {
        quizAttemptId: savedQuizAttempt.pk_quiz_attempt_id,
        marksObtained: savedQuizAttempt.marks_obtained,
        totalMarks: savedQuizAttempt.total_marks,
        notificationId : notificationId
      },
    };
  }

  async getQuizAttempts(userID: number, courseID: number): Promise<any> {
    // Fetch all quiz attempts
    const userCourseMapping = await this.userCourseMappingRepository.find({
      where: {
        fk_course_id: courseID,
        fk_user_id: userID,
      },
    });

    if (!userCourseMapping || userCourseMapping.length === 0) {
      throw new NotFoundException({
        statusMessage: 'User-course mapping not found',
      });
    }

    // Fetch quiz attempts based on the user-course mapping
    const quizAttempts = await this.quizAttemptRepository.find({
      where: {
        fk_user_course_map_id: userCourseMapping[0].pk_user_course_map_id,
      },
    });

    // Transform and sort the data in descending order
    const transformedAttempts = quizAttempts
      .map((attempt) => ({
        quizAttemptID: attempt.pk_quiz_attempt_id,
        marksObtained: attempt.marks_obtained,
        totalMarks: attempt.total_marks,
        createdDate: attempt.created_date.toLocaleDateString(),
      }))
      .sort((a, b) => b.quizAttemptID - a.quizAttemptID);

    return {
      statusMessage: 'Success',
      attemptHistory: transformedAttempts,
    };
  }

  async getQuizAttemptDetails(quizAttemptID: number, userID: number, courseID: number): Promise<any> {
    const userCourseMapping = await this.userCourseMappingRepository.find({
      where: {
        fk_course_id: courseID,
        fk_user_id: userID,
      },
    });

    if (!userCourseMapping || userCourseMapping.length === 0) {
      throw new NotFoundException({
        statusMessage: 'User-course mapping not found',
      });
    }

    // Find the quiz attempt by quizAttemptId
    const quizAttempt = await this.quizAttemptRepository.findOne({
      where: { pk_quiz_attempt_id: quizAttemptID },
    });

    // If the quiz attempt doesn't exist, throw an error
    if (!quizAttempt) {
      throw new NotFoundException({
        statusMessage: `Quiz attempt with ID ${quizAttemptID} not found`,
      });
    }

    // Parse the attemptSnapshot string to a structured object
    let attemptSnapshot: any[] = [];
    if (quizAttempt.attempt_snapshot) {
      attemptSnapshot = JSON.parse(quizAttempt.attempt_snapshot);
    }

    // Format the attemptSnapshot data in the desired structure
    const formattedSnapshot = attemptSnapshot.map((snapshot) => ({
      questionText: snapshot.questionText,
      options: snapshot.options.map((option) => ({
        optionContent: option.optionContent,
      })),
      selectedOption: snapshot.options.find((option) => option.optionId === snapshot.selectedOptionID)?.optionContent || null,
      selectedOptionExplanation: snapshot.selectedOptionExplanation,
      correctOption: snapshot.options.find((option) => option.optionId === snapshot.correctOptionID)?.optionContent || null,
    }));

    // Return the relevant fields, including the formatted attempt snapshot
    return {
      statusMessage: 'Success',
      quizAttemptID: quizAttempt.pk_quiz_attempt_id,
      quizSnapshot: formattedSnapshot,
    };
  }
}