import { Module } from '@nestjs/common';
import { MaterialsService } from './materials.service';
import { MaterialsController } from './materials.controller';
import { ReferenceMaterial} from './entity/materials.entity';
import { CoursesLookup } from 'src/courses-lookup/entity/courses.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ValidationService } from 'src/validations/validation.service';
@Module({
  imports: [TypeOrmModule.forFeature([ReferenceMaterial, CoursesLookup])],
  providers: [MaterialsService,ValidationService],
  controllers: [MaterialsController]
})
export class MaterialsModule {}
