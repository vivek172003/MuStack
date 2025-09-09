import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Question } from 'src/questions/entity/questions.entity';
import { KnowledgeTestAttemptDetails } from './entity/attempt.entity';
import { UserTopicMapping } from 'src/user-topic-mapping/entity/employee-topic-map.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { UserCourseMapping } from 'src/user-course-mapping/entity/employee-course.entity';
import { TopicCourseMapping } from 'src/topic_course_mapping/entity/topic_course_mapping.entity';

@Injectable()
export class KnowledgeTestService {
  constructor(
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>,
    
    @InjectRepository(KnowledgeTestAttemptDetails)
    private readonly attemptRepository: Repository<KnowledgeTestAttemptDetails>,

    @InjectRepository(UserTopicMapping)
    private readonly userTopicMappingRepository: Repository<UserTopicMapping>,

    @InjectRepository(UserDetails)
    private readonly userRepository: Repository<UserDetails>,

    @InjectRepository(UserCourseMapping)
    private readonly userCourseMappingRepository: Repository<UserCourseMapping>,

    @InjectRepository(TopicCourseMapping)
    private readonly topicCourseMappingRepository: Repository<TopicCourseMapping>
  ) {}

  async getKnowledgeTestQuestions(courseID: number, topicID: number, userID: number) {
    // Step 1: Validate if the user exists
    const userExists = await this.userRepository
      .createQueryBuilder('users')
      .where('users.pk_user_id = :userID', { userID })
      .getOne();

    if (!userExists) {
      throw new NotFoundException('User not found');
    }

    // Step 2: Check if the user is enrolled in the course
    const isEnrolled = await this.topicCourseMappingRepository.query(
      `SELECT *
       FROM mustack.user_course_mapping AS userCourse
       INNER JOIN mustack.topic_course_mapping AS topicCourse
       ON userCourse.fk_course_id = topicCourse.fk_course_id
       WHERE userCourse.fk_user_id = $1
       AND topicCourse.fk_course_id = $2`,
      [userID, courseID]
    );
    
    if (!isEnrolled || isEnrolled.length === 0) {
      throw new ForbiddenException('User not enrolled in course');
    }

    // Fetch the topic-course mapping
    const topicCourseMapping = await this.topicCourseMappingRepository.findOne({
      where: { fk_topic_id: topicID, fk_course_id: courseID },
    });

    if (!topicCourseMapping) {
      throw new NotFoundException('Topic-course mapping not found');
    }

    // Step 3: Retrieve knowledge test questions
    const rawResults = await this.questionRepository
      .createQueryBuilder('question')
      .innerJoin('question.topicCourseMapping', 'topicCourse')
      .innerJoin('question.questionTypeMapping', 'questionTypeMapping')
      .innerJoin('questionTypeMapping.questionType', 'questionType')
      .leftJoin('question.options', 'option') 
      .where('topicCourse.fk_course_id = :courseID', { courseID })
      .andWhere('topicCourse.fk_topic_id = :topicID', { topicID })
      .andWhere('questionType.question_type_description = :typeName', { typeName: 'Knowledge Test Question' })
      .andWhere('question.is_active = :isActive', { isActive: true })
      .select([
        'question.pk_question_id AS questionID',
        'question.question_text AS questionText',
        'option.pk_option_id AS optionID',
        'option.option_content AS optionText',
      ])
      .orderBy('question.pk_question_id', 'ASC')
      .addOrderBy('option.pk_option_id', 'ASC')
      .getRawMany();

    if (!rawResults || rawResults.length === 0) {
      return {
        statusMessage: 'No questions are found for this topic',
        responseBody: []
      };
    }

    const questionsMap = new Map<number, any>();

    rawResults.forEach((row) => {
      if (!questionsMap.has(row.questionid)) {
        questionsMap.set(row.questionid, {
          questionID: row.questionid,
          questionText: row.questiontext,
          options: [], // Initialize options array
        });
      }

      // Add option only if it exists
      if (row.optionid && row.optiontext) {
        questionsMap.get(row.questionid).options.push({
          optionID: row.optionid,
          optionText: row.optiontext,
        });
      }
    });

    // Convert map values to an array
    const formattedQuestions = Array.from(questionsMap.values());

    return {
      statusMessage: 'Success',
      questions: formattedQuestions,
    };
  }

  async getQuestionCount(courseID: number, topicID:number): Promise<number> {
    return await this.questionRepository
      .createQueryBuilder('q3')
      .innerJoin('question_type_mapping', 'q2', 'q3.pk_question_id = q2.fk_question_id')
      .innerJoin('question_type_lookup', 'q1', 'q1.pk_question_type_id = q2.fk_question_type_id')
      .innerJoin('topic_course_mapping', 'mapping', 'q3.fk_topic_course_mapping_id = mapping.pk_topic_course_mapping_id')
      .where('mapping.fk_course_id = :courseID', { courseID })
      .andWhere('mapping.fk_topic_id = :topicID', { topicID })
      .andWhere('q2.fk_question_type_id = :type', { type: 3 })
      .getCount();
  }

  async submitKnowledgeTest(userID: string, requestBody: { courseID: number; topicID: number; attemptSnapshot: { questionID: number; selectedOptionID: number }[] }) {
    const { courseID, topicID, attemptSnapshot } = requestBody;

    // Validate inputs
    if (!userID || !topicID || !courseID || !attemptSnapshot) {
      throw new BadRequestException('Invalid request parameters');
    }

    if (attemptSnapshot.some(attempt =>
      !attempt ||
      typeof attempt !== 'object' ||
      !('questionID' in attempt) ||
      !('selectedOptionID' in attempt) ||
      typeof attempt.questionID !== 'number' ||
      !Number.isInteger(attempt.questionID) ||
      attempt.questionID <= 0 ||
      (attempt.selectedOptionID !== null && 
       attempt.selectedOptionID !== undefined && 
       (typeof attempt.selectedOptionID !== 'number' || 
        !Number.isInteger(attempt.selectedOptionID) || 
        attempt.selectedOptionID <= 0))
    )) {
      throw new BadRequestException('Invalid attempt snapshot');
    }

    // Convert userID to number for repository queries
    const parsedUserID = parseInt(userID, 10);
    if (isNaN(parsedUserID)) {
      throw new BadRequestException('Invalid user ID');
    }

    // Check if user exists
    const user = await this.userRepository.findOne({
      where: { pk_user_id: parsedUserID },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Verify User-Course Mapping Exists
    const userCourseMapping = await this.userCourseMappingRepository.findOne({
      where: { fk_user_id: parsedUserID, fk_course_id: courseID },
    });

    if (!userCourseMapping) {
      throw new NotFoundException('User is not mapped to this course');
    }

    // Verify User-Topic Mapping Exists
    const userTopicMapping = await this.userTopicMappingRepository.findOne({
      where: { fk_user_id: parsedUserID, fk_topic_id: topicID },
    });

    if (!userTopicMapping) {
      throw new NotFoundException('User is not mapped to this topic');
    }

    // Extract user-selected options from attemptSnapshot
    const userAnswers = attemptSnapshot.reduce((acc, attempt) => {
      acc[attempt.questionID] = attempt.selectedOptionID;
      return acc;
    }, {}); 

    // Extract question IDs from the attemptSnapshot
    const questionIDs = Object.keys(userAnswers).map(id => parseInt(id, 10));

    // Fetch correct answers & selected option details
    const questions = await this.questionRepository
      .createQueryBuilder('question')
      .innerJoin('question_type_mapping', 'questionTypeMapping', 'questionTypeMapping.fk_question_id = question.pk_question_id')
      .innerJoin('question_type_lookup', 'questionType', 'questionType.pk_question_type_id = questionTypeMapping.fk_question_type_id')
      .innerJoin('topic_course_mapping', 'topicCourse', 'topicCourse.fk_course_id = :courseID', { courseID })
      .innerJoin('question_options', 'correctOption', 'correctOption.fk_question_id = question.pk_question_id AND correctOption.is_correct = true')
      .leftJoin('question_options', 'selectedOption', `
        selectedOption.fk_question_id = question.pk_question_id 
        AND (selectedOption.pk_option_id IN (:...userAnswers) OR selectedOption.pk_option_id IS NULL)`, 
        { userAnswers: Object.values(userAnswers).filter(id => id !== null) }
      )
      .where('topicCourse.fk_topic_id = :topicID', { topicID })
      .andWhere('questionType.question_type_description = :typeName', { typeName: 'Knowledge Test Question' })
      .andWhere('question.pk_question_id IN (:...questionIDs)', { questionIDs }) // Filter by questionIDs
      .select([
        'question.pk_question_id AS "questionID"',
        'question.question_text AS "questionText"',
        'correctOption.pk_option_id AS "correctOptionID"',
        'correctOption.option_content AS "correctOptionContent"',
        'selectedOption.pk_option_id AS "selectedOptionID"',
        'selectedOption.option_content AS "selectedOptionContent"',
        'selectedOption.option_explanation AS "selectedOptionExplanation"'
      ])
      .getRawMany();

    // Deduplicate questions by questionID
    const uniqueQuestions = new Map<number, any>();
    questions.forEach((question) => {
      if (!uniqueQuestions.has(question.questionID)) {
        uniqueQuestions.set(question.questionID, question);
      }
    });
    const deduplicatedQuestions = Array.from(uniqueQuestions.values());

    // Fetch all options for each question
    const allOptions = await this.questionRepository.query(
      `SELECT 
          q1.pk_question_id AS "questionID",
          q2.pk_option_id AS "optionId",
          q2.option_content AS "optionContent"
      FROM 
          mustack.questions q1
      INNER JOIN 
          mustack.question_options q2 ON q1.pk_question_id = q2.fk_question_id
      WHERE 
          q1.pk_question_id = ANY($1);`, [questionIDs]);

    // Organize options by question
    const optionsMap = allOptions.reduce((acc, opt) => {
      if (!acc[opt.questionID]) acc[opt.questionID] = [];
      acc[opt.questionID].push({
        optionId: opt.optionId,
        optionContent: opt.optionContent
      });
      return acc;
    }, {});

    // Calculate marks
    let marksObtained = 0;
    const totalMarks = await this.questionRepository.count({
      where: {
        fk_topic_course_mapping_id: (await this.topicCourseMappingRepository.findOne({
          where: { fk_course_id: courseID, fk_topic_id: topicID },
        }))?.pk_topic_course_mapping_id, 
        questionTypeMapping: { fk_question_type_id: 3 } // Knowledge Test Question
      }
    });

    const formattedAttemptSnapshot = deduplicatedQuestions.map(question => {
      const selectedOptionID = userAnswers[question.questionID] ?? null;
      const isCorrect = selectedOptionID === question.correctOptionID;
      if (selectedOptionID !== null && isCorrect) marksObtained++;

      return {
        questionID: question.questionID,
        questionText: question.questionText,
        options: optionsMap[question.questionID].map(opt => ({
          optionID: opt.optionId, 
          optionText: opt.optionContent, 
        })),
        selectedOptionID: selectedOptionID,
        selectedOptionText: selectedOptionID ? question.selectedOptionContent : "Not Attempted",
        selectedOptionExplanation: selectedOptionID ? question.selectedOptionExplanation : "No explanation provided.",
        correctOptionID: question.correctOptionID,
        correctOptionText: question.correctOptionID ? question.correctOptionContent : "Not Attempted",
        correctOptionExplanation: question.correctOptionExplanation
      };
    });

    // Save attempt details to Knowledge_Test_Attempt_Details
    const attemptRecord = this.attemptRepository.create({
      fk_user_topic_map_id: userTopicMapping.pk_user_topic_map_id,
      attempt_snapshot: JSON.stringify(formattedAttemptSnapshot),
      marks_obtained: marksObtained,
      total_marks: totalMarks,
      created_by: parsedUserID,
      created_date: new Date(),
    });

    const savedAttempt = await this.attemptRepository.save(attemptRecord);

    return {
      statusMessage: 'Success',
      testAttemptId: savedAttempt.pk_knowledge_test_attempt_id,
      attemptSnapshot: JSON.parse(savedAttempt.attempt_snapshot).map(question => ({
        questionID: question.questionID,
        questionText: question.questionText,
        isCorrect: question.selectedOptionID === question.correctOptionID,
        selectedOptionExplanation: question.selectedOptionExplanation,
        correctOptionID: question.correctOptionID,
        correctOptionText: question.correctOptionText
      })),
      marksObtained: savedAttempt.marks_obtained,
      totalMarks: savedAttempt.total_marks
    }; 
  }
}