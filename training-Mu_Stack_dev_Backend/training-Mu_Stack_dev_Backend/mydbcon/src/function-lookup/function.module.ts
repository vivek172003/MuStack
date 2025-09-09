import { Module } from '@nestjs/common';
import { FunctionController } from './function.controller';
import { FunctionService } from './function.service';
import { Function } from './entity/function.entity';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [TypeOrmModule.forFeature([Function])],
  controllers: [FunctionController],
  providers: [FunctionService]
})
export class FunctionModule {}
