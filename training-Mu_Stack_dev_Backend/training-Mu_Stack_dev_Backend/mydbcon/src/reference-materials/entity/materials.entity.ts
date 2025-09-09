import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { CoursesLookup } from 'src/courses-lookup/entity/courses.entity';
import { BaseEntity } from 'src/createdupdated/base.entity';

@Entity('reference_materials',{ schema: 'mustack' })
export class ReferenceMaterial extends BaseEntity {
  @PrimaryGeneratedColumn()
  pk_reference_material_id: number;
  
  @Column()
  fk_course_id: number;

  @Column({unique : true})
  material_title: string;
  
  @Column()
  material_description: string;

  @ManyToOne(() => CoursesLookup, (course) => course.referenceMaterials, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_course_id' })
  course: CoursesLookup;

  /** Store file path instead of binary content */
  @Column({ type: 'text', unique : true }) 
  reference_material_path: string;

  @Column({ default: true })
  is_active: boolean;

  
}
