import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Forum } from './entity/forum.entity';
import { CreateForumDto } from './dto/create-forum.dto';
import { UpdateForumDto } from './dto/update-forum.dto';
import { ForumReply } from '../forum-replies/entity/forum-replies.entity';
import { UserDetails } from 'src/user-details/entity/employee.entity';
import { ForumUtils } from './forum.utils';
import { ValidationService } from 'src/validations/validation.service';

@Injectable()
export class ForumService {
  constructor(
    @InjectRepository(Forum)
    private readonly forumRepository: Repository<Forum>,
    @InjectRepository(ForumReply)
    private readonly forumReplyRepository: Repository<ForumReply>,
    @InjectRepository(UserDetails)
    private readonly employeeRepository: Repository<UserDetails>,
    private readonly forumUtils: ForumUtils,
    private readonly validationService: ValidationService
  ) {}


  async createForum(createForumDto: CreateForumDto): Promise<any> {
    try {
      // Validate user exists
      const user = await this.employeeRepository.findOne({
        where: { pk_user_id: createForumDto.createdBy },
      });
      
      if (!user) {
        throw new NotFoundException('User not found');
      }
      const newForum = this.forumRepository.create({
        fk_user_id: createForumDto.userId,
        forum_title: createForumDto.forumTitle,
        forum_text: createForumDto.forumText,
        fk_course_id: createForumDto.courseId,
        created_by: createForumDto.createdBy,
        updated_by: createForumDto.updatedBy,
        created_date: new Date(),
        updated_date: new Date()
      });

      const savedForum = await this.forumRepository.save(newForum);
      return { 
        success: true, 
        message: 'Forum successfully created', 
        forumId: savedForum.pk_forum_id 
      };

    } catch (error) {
      console.error('Error creating forum:', error);
      throw this.validationService.errorMessage(error);
    }
  }

  async findAll(userID: number, page: number = 1, limit: number = 10): Promise<any> {
    try {
      const skip = (page - 1) * limit;
      
      const totalCount = await this.forumRepository.count();
      
      const forums = await this.forumRepository.find({
        relations: ['userDetails', 'course', 'forumReply', 'forumReply.user', 'forumReply.upVote'],
        order: {
          updated_date: 'DESC'
        },
        skip: skip,  //offset
        take: limit  //limit
      });

      // Use the utility function to format forums by user
      const formattedResponse = this.forumUtils.formatForumsByUser(forums, userID);

      return {
        userDetails: formattedResponse,
        meta: {
          currentPage: page,
          totalPages: Math.ceil(totalCount / limit),
          totalItems: totalCount,
          itemsPerPage: limit
        }
      };
    } catch (error) {
      console.error(error);
      return { success: false, message: 'Failed to retrieve forums' };
    }
  }

  async findByUserId(userId: number, page: number = 1, limit: number = 10): Promise<any> {
    try {
      const skip = (page - 1) * limit;
      
      const totalCount = await this.forumRepository.count({
        where: { fk_user_id: userId }
      });
      
      const forums = await this.forumRepository.find({
        where: { fk_user_id: userId },
        relations: ['userDetails', 'course', 'forumReply', 'forumReply.user', 'forumReply.upVote'],
        order: {
          updated_date: 'DESC'
        },
        skip: skip,
        take: limit
      });

      if (!forums || forums.length === 0) {
        return {
          userDetails: [],
          meta: {
            currentPage: page,
            totalPages: 0,
            totalItems: 0,
            itemsPerPage: 10
          }
        };
      }

      // Use the utility function to format forums by user
      const formattedResponse = this.forumUtils.formatForumsByUser(forums, userId);

      return {
        userDetails: formattedResponse,
        meta: {
          currentPage: page,
          totalPages: Math.ceil(totalCount / limit),
          totalItems: totalCount,
          itemsPerPage: limit
        }
      };
    } catch (error) {
      console.error(`Error finding forums for user ${userId}:`, error);
      return { success: false, message: `Failed to retrieve forums` };
    }
  }

  async findRepliesByUserId(userId: number, page: number = 1, limit: number = 10): Promise<any> {
    try {
      const skip = (page - 1) * limit;

      // Step 1: Fetch replies by the user, ordered by created_date DESC
      const replies = await this.forumReplyRepository.find({
        where: { fk_user_id: userId },
        relations: ['forum', 'forum.userDetails', 'forum.course', 'user', 'upVote'],
        order: { created_date: 'DESC' }
      });

      if (!replies || replies.length === 0) {
        return {
          UserDetails: [],
          meta: {
            currentPage: page,
            totalPages: 0,
            totalItems: 0,
            itemsPerPage: limit
          }
        };
      }

      // Step 2: Get unique forum IDs ordered by latest reply
      const seen = new Set<number>();
      const orderedForumIds = replies
      .filter(reply => reply?.forum?.pk_forum_id) // Ensure the forum ID exists
        .map(reply => reply.forum.pk_forum_id) //ectracts the forum ID from the reply
        .filter(forumId => {
          if (seen.has(forumId)) return false;
          seen.add(forumId);                  //append the forum ID to the set(seen)
          return true;
        });

      const totalCount = orderedForumIds.length;
      const paginatedForumIds = orderedForumIds.slice(skip, skip + limit); //cutting my array to the limit

      if (!paginatedForumIds.length) {
        return {
          userDetails: [],
          meta: {
            currentPage: page,
            totalPages: Math.ceil(totalCount / limit),
            totalItems: totalCount,
            itemsPerPage: limit
          }
        };
      }

      // Step 3: Fetch forums for the paginated forum IDs
      const forums = await this.forumRepository.find({
        where: { pk_forum_id: In(paginatedForumIds) },
        relations: ['userDetails', 'course']
      });

      // Step 4: Reorder forums to match the reply order
      const forumMap = new Map(forums.map(f => [f.pk_forum_id, f]));  //create mapp btw forum ID and forum object
      const sortedForums = paginatedForumIds  //get forum with data which was mapped before for the page
        .map(id => forumMap.get(id))
        .filter(forum => !!forum); // as filter worke son boolean we use !!

      // Use the utility function with custom reply extraction
      const formattedResponse = this.forumUtils.formatForumsByUserWithCustomReplies(sortedForums, userId, replies);

      return {
        userDetails: formattedResponse,
        meta: {
          currentPage: page,
          totalPages: Math.ceil(totalCount / limit),
          totalItems: totalCount,
          itemsPerPage: limit
        }
      };
    } catch (error) {
      console.error(`Error finding forum replies for user ${userId}:`, error);
      return { success: false, message: 'Failed to retrieve forum replies' };
    }
  }

  async update(updateForumDto: UpdateForumDto, userID: number): Promise<any> {
    try {
      const forum = await this.forumRepository.findOne({
        where: { pk_forum_id: updateForumDto.forumId }
      });

      if (!forum) {
        throw new NotFoundException('Forum not found');
      }

      // Authorization check
      if (forum.fk_user_id !== userID) {
        throw new BadRequestException('You are not authorized to update this forum');
      }
      // Validate forum title if provided

      // Update fields
      if (updateForumDto.forumTitle) forum.forum_title = updateForumDto.forumTitle;
      if (updateForumDto.forumText) forum.forum_text = updateForumDto.forumText;
      if (updateForumDto.courseId) forum.fk_course_id = updateForumDto.courseId;
      forum.updated_by = userID;
      forum.updated_date = new Date();

      await this.forumRepository.save(forum);
      return { success: true, message: 'Forum successfully updated' };

    } catch (error) {
      throw this.validationService.errorMessage(error);
    }
  }


  async remove(forumId: number, userID: number, userRole: string): Promise<any> {
    try {
      const forum = await this.forumRepository.findOne({ 
        where: { pk_forum_id: forumId } 
      });
  
      if (!forum) {
        return { success: false, message: 'Forum not found' };
      }
  
      // Check if user is authorized to delete this forum
      // Allow deletion if user is the owner OR an admin
      if (forum.fk_user_id !== userID && userRole !== 'Admin') {  //will change string to id furthre
        return { 
          success: false, 
          message: 'You are not authorized to delete this forum'
        };
      }
  
      await this.forumRepository.remove(forum);
      return { success: true, message: 'Forum successfully deleted' };
    } catch (error) {
      console.error('Error deleting forum:', error);
      return { success: false, message: 'Failed to delete forum' };
    }
  }

  async getAllCourseNames(): Promise<any> {
    try {
      // Find all forums and get unique courses from them
      const forums = await this.forumRepository.find({
        relations: ['course'],
        select: ['fk_course_id']
      });
      
      // Extract unique courses
      const courseMap = new Map();
      forums.forEach(forum => {
        if (forum.course && !courseMap.has(forum.course.pk_course_id)) {  // checks wether the course ID is already in the Coursemap or not 
          courseMap.set(forum.course.pk_course_id, {
            courseId: forum.course.pk_course_id,
            courseName: forum.course.course_title
          });
        }
      });  //this is to get unique course ID and course name
        
      
      const courses = Array.from(courseMap.values());    // Convert map to array i.e get the values of the map as object of cName and cID and make them array.
      
      // Sort by course name base on alphabeical order
      courses.sort((a, b) => 
        a.courseName && b.courseName 
          ? a.courseName.localeCompare(b.courseName)
          : 0
      );
      
      return {
        success: true,
        courses: courses
      };
    } catch (error) {
      console.error('Error fetching course names:', error);
      return { success: false, message: 'Failed to retrieve course names' };
    }
  }

  async findByCourse(userID: number, courseId: number, page: number = 1, limit: number = 10): Promise<any> {
    try {
      const skip = (page - 1) * limit;
      
      const totalCount = await this.forumRepository.count({
        where: { fk_course_id: courseId }
      });
      
      const forums = await this.forumRepository.find({
        where: { fk_course_id: courseId },
        relations: ['userDetails', 'course', 'forumReply', 'forumReply.user', 'forumReply.upVote'],
        order: { updated_date: 'DESC' },
        skip: skip,
        take: limit
      });

      if (!forums || forums.length === 0) {
        return {
          courseDetails: [],
          meta: {
            currentPage: page,
            totalPages: 0,
            totalItems: 0,
            itemsPerPage: limit
          },
          message: `No forums found for the selected course`
        };
      }

      // Use the utility function to format forums by course
      const formattedResponse = this.forumUtils.formatForumsByCourse(forums, userID);

      return {
        courseDetails: formattedResponse,
        meta: {
          currentPage: page,
          totalPages: Math.ceil(totalCount / limit),
          totalItems: totalCount,
          itemsPerPage: limit
        }
      };
    } catch (error) {
      console.error('Error finding forums by course:', error);
      return { success: false, message: 'Failed to retrieve forums by course' };
    }
  }
}