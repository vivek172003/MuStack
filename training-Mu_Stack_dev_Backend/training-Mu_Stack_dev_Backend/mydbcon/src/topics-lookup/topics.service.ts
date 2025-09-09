import { Injectable, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TopicLookup } from './entity/topics.entity';
import { CreateTopicDto } from './dto/create-topics.dto';
import { UpdateTopicDto } from './dto/update-topics.dto';
import { UserDetails } from 'src/user-details/entity/employee.entity';

@Injectable()
export class TopicsService {
  constructor(
    @InjectRepository(TopicLookup)
    private readonly topicRepository: Repository<TopicLookup>,
    @InjectRepository(UserDetails)
    private readonly employeeRepository: Repository<UserDetails>,
  ) {}

  async create(createTopicDto: CreateTopicDto) {
    try {
      const user = await this.employeeRepository.findOne({
        where: { pk_user_id: createTopicDto.createdBy },
      });
      
      if (!user) {
        throw new NotFoundException('User not found');
      }

      let newTopic = this.topicRepository.create({
        topic_name: createTopicDto.topicName,
        created_by: createTopicDto.createdBy
      });

      newTopic = createTopicDto.isActive
        ? { ...newTopic, is_active: createTopicDto.isActive }
        : newTopic;

      const res = await this.topicRepository.save(newTopic);

      return {
        message: `Topic with ID ${res.pk_topic_id} is Created Successfully!!`,
        topicInfo: {
          topicID: res.pk_topic_id,
          topicName: res.topic_name
        }
      };
    } catch (error) {
      throw new InternalServerErrorException('Failed to create topic');
    }
  }

  async findAll() {
    try {
      const res = await this.topicRepository.find();
        const topics=res.map((item) => ({
          topicID: item.pk_topic_id,
          topicName: item.topic_name
        }))
      return topics
    } catch (error) {
      throw new InternalServerErrorException('Failed to retrieve topics');
    }
  }


  // async findOne(pk_topic_id: number) {
  //   const topic = await this.topicRepository.findOne({ where: { pk_topic_id }, relations: ['course','subtopics'] });
  //   if (!topic) {
  //     throw new NotFoundException('Topic not found');
  //   }
  //   return({topicID: topic.pk_topic_id, topicName: topic.topic_name, isActive: topic.is_active , subtopicInfo: topic.subtopics.map((item)=>{return({subtopicID: item.pk_subtopic_id,subtopicName: item.subtopic_name, subtopicContent: item.subtopic_content, topicInfo: {topicID:item.topicLookup.pk_topic_id, topicName:item.topicLookup.topic_name}})})})
  // }

  async update(topicID: number, updateTopicDto: UpdateTopicDto) {

    try {
      const topic = await this.topicRepository.findOne({
        where: { pk_topic_id: topicID }
      });

      if (!topic) {
        throw new NotFoundException('Topic not found');
      }

      let updatedTopic = {};
      if (updateTopicDto.topicName) updatedTopic = { ...updatedTopic, topic_name: updateTopicDto.topicName };
      if (updateTopicDto.isActive || typeof updateTopicDto.isActive === 'boolean') updatedTopic = { ...updatedTopic, is_active: updateTopicDto.isActive };
      if (updateTopicDto.comments) updatedTopic = { ...updatedTopic, comments: updateTopicDto.comments };

      console.log(updatedTopic)
      Object.assign(topic, updatedTopic);

      const res = await this.topicRepository.save(topic);

      return {
        message: `Topic with ID ${res.pk_topic_id} is updated successfully`
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Failed to update topic');
    }
  }

  // async remove(topic_id: number) {
  //   const topic = await this.topicRepository.findOne({ where: { pk_topic_id: topic_id }, relations: ['course','subtopics'] });
  //   if (!topic) {
  //     throw new NotFoundException('Topic not found');
  //   }
  //   await this.attemptRepository.delete({ pk_knowledge_test_attempt_id: topic_id });
  //   await this.topicRepository.delete(topic);
  //   return {message: `Topic with ID ${topic.pk_topic_id} is Deleted successfully`}
  // }
}
