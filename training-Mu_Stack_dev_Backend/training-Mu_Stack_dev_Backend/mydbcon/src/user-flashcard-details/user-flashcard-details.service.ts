import { BadRequestException, ForbiddenException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserFlashcardDetails } from './entity/user-flashcard-details.entity';
import { Question } from 'src/questions/entity/questions.entity';
import { Options } from 'src/question-options/entity/options.entity';
import { TopicCourseMapping } from 'src/topic_course_mapping/entity/topic_course_mapping.entity';
import { UserCourseMapping } from 'src/user-course-mapping/entity/employee-course.entity';

@Injectable()
export class UserFlashcardDetailsService {
  constructor(
    @InjectRepository(UserFlashcardDetails)
    private readonly userFlashcardDetailsRepository: Repository<UserFlashcardDetails>,
 
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>,
 
    @InjectRepository(Options)
    private readonly optionsRepository: Repository<Options>,
 
    @InjectRepository(TopicCourseMapping)
    private readonly topicCourseMappingRepository: Repository<TopicCourseMapping>,

    @InjectRepository(UserCourseMapping)
    private readonly userCourseMappingRepository: Repository<UserCourseMapping>,
  ) {}

  async getFlashcardsByTopicAndUser(topicID: number, userID: number,courseID:number): Promise<any> {
 
    if (!topicID || !userID || !courseID) {
      throw new BadRequestException({
        statusMessage: 'Bad Request'
      });
    }
 
    try {
      // Step 1: Validate if the user exists
      const userExists = await this.userCourseMappingRepository
      .createQueryBuilder('users')
      .where('users.fk_user_id = :userID', { userID })
      .getOne();
 
      if (!userExists) {
        throw new NotFoundException({
          statusMessage: 'Not Found'
        });
      }
      console.log("ka",userExists);
 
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
      console.log(isEnrolled);
     
      if (!isEnrolled || isEnrolled.length === 0) {
        throw new ForbiddenException({
          statusMessage: 'Forbidden'
        });
      }
 
      // Fetch the topic-course mapping
      const topicCourseMapping = await this.topicCourseMappingRepository.findOne({
        where: { fk_topic_id: topicID, fk_course_id:courseID },
      });
      console.log(topicCourseMapping)
 
      if (!topicCourseMapping) {
        throw new NotFoundException({
          statusMessage: 'Not Found'
        });
      }
      console.log("hello")
 
      // Step 3: Retrieve flashcard questions
      const questions = await this.questionRepository
      .createQueryBuilder('question')
      .innerJoin('question.topicCourseMapping', 'topicCourse')
      .innerJoin('question.questionTypeMapping', 'questionTypeMapping')
      .innerJoin('questionTypeMapping.questionType', 'questionType')
      .leftJoin('question.options', 'option') 
      .where('topicCourse.fk_course_id = :courseID', { courseID })
      .andWhere('topicCourse.fk_topic_id = :topicID', { topicID })
      .andWhere('questionType.question_type_description = :typeName', { typeName: 'Flashcard Question' })
      .andWhere('question.is_active = :isActive', { isActive: true })
      .select([
        'question.pk_question_id AS questionID',
        'question.question_text AS questionText',
        'option.pk_option_id AS answerID',
        'option.option_content AS answerText',
      ])
      .getRawMany();
      console.log(questions)
 
      if (!questions || questions.length === 0) {
        return {
          statusMessage: 'No questions are found for this topic',
          responseBody:[]
        };
      }
 
      // Fetch flashcards
      const flashcards = await Promise.all(
        questions.map(async (question) => {
          const options = await this.optionsRepository.find({
            where: { fk_question_id: question.questionid },
          });

          const userFlashcard = await this.userFlashcardDetailsRepository.findOne({
            where: { fk_user_id: userID, fk_question_id: question.questionid },
          });

          return {
            questionID: question.questionid,
            questionText: question.questiontext, 
            answerID: options.find((option) => option.is_correct)?.pk_option_id || null,
            answerText: options.find((option) => option.is_correct)?.option_content || null,
            flashcardStatus: userFlashcard ? userFlashcard.flashcard_status : false  
          };                  
        })
      );
      return {
        statusMessage: 'Success',
        responseBody: flashcards
      };
    } catch (error) {
      throw new InternalServerErrorException({
        statusMessage: error.message || 'An unexpected error occurred.'
      });
    }
  }
 
  async updateFlashcardStatus(userID: number, questionID: number, flashcardStatus: boolean): Promise<any> {
    console.log('Updating Flashcard Status - UserID:', userID, 'QuestionID:', questionID, 'New Status:', flashcardStatus);
 
    try {
      // Check if flashcard entry exists
      let userFlashcard = await this.userFlashcardDetailsRepository.findOne({
        where: { fk_user_id: userID, fk_question_id: questionID },
      });
 
      if (!userFlashcard) {
        // Create a new entry if it doesn't exist
        userFlashcard = this.userFlashcardDetailsRepository.create({
          fk_user_id: userID,
          fk_question_id: questionID,
          flashcard_status: flashcardStatus,
          created_by: userID,
        });
        console.log('Creating new flashcard entry:', userFlashcard);
 
        await this.userFlashcardDetailsRepository.save(userFlashcard);
      } else {
        userFlashcard.flashcard_status = flashcardStatus;
        await this.userFlashcardDetailsRepository.save(userFlashcard);
      }
      return {
        statusMessage: 'Flashcard status updated successfully.',
      }
    } catch (error) {
      throw new InternalServerErrorException({
        statusMessage: error.message || 'An unexpected error occurred.'
      });
    }
  }
}
 
 