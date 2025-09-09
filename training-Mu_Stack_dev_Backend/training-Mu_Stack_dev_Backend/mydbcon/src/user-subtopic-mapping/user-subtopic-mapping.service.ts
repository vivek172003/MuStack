import { BadRequestException, Injectable} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserSubtopicMapping } from './entity/user-subtopic-mapping.entity';
 
@Injectable()
export class UserSubtopicMappingService {
  constructor(
    @InjectRepository(UserSubtopicMapping)
    private readonly userSubtopicMappingRepository: Repository<UserSubtopicMapping>,
  ) {}

  async markAsCompleted(userID: number, data: { subtopicID: number }) {
    try {
      const { subtopicID } = data;

      if (!userID || !subtopicID) { 
        throw new BadRequestException('userID and subtopicID are required');
      }

      const existing = await this.userSubtopicMappingRepository.findOne({
        where: {
          fk_user_id: userID,
          fk_subtopic_id: subtopicID,
        },
      });

      if (existing) {
        existing.is_completed = true;
        await this.userSubtopicMappingRepository.save(existing);
      } else {
        const newMapping = this.userSubtopicMappingRepository.create({
          fk_user_id: userID,
          fk_subtopic_id: subtopicID,
          is_completed: true,
          created_by:userID
        });
        await this.userSubtopicMappingRepository.save(newMapping);
      }
      return {
        message: 'Subtopic completed successfully',
      };
    } catch (error) {
      console.error(error)
      throw error;
    }
  }
}