import { Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Function } from './entity/function.entity';

@Injectable()
export class FunctionService {
  constructor(
    @InjectRepository(Function)
    private readonly functionsRepository: Repository<Function>,
  ) {}
  
  async findAll() {
    try{
      const functions= await this.functionsRepository.find();
      if(!functions){
        throw new NotFoundException('Functions Not Found')
      }
      return functions.map((item)=>({
        functionID: item.pk_function_id,
        functionName: item.function_name,
        functionDescription: item.function_description
      }))
    }
    catch(error){
      throw new InternalServerErrorException(error.message)
    }
    
  }

}




