import {
  Controller,
  Post,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  UseGuards,
  Req,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { DataStorageService } from "./data-storage.service"
import { ExcelHandlingService } from './excel-handling.service'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from 'src/auth/auth.guard';
import { randomUUID } from 'crypto';

// Define the response interface here to avoid the import issue
interface StandardResponse<T> {
  statusCode: number;
  statusMessage: string;
  responseBody: T;
}

@ApiTags("ExcelCourses")
@ApiBearerAuth()
@Controller('courses')
export class CourseController {
  constructor(
    private readonly dataStorageService: DataStorageService,
    private readonly excelHandlingService: ExcelHandlingService,
  ) {}

  @UseGuards(AuthGuard)
  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (req, file, cb) => {
          const uploadPath = './Uploads';
          if (!existsSync(uploadPath)) {
            mkdirSync(uploadPath);
          }
          cb(null, uploadPath);
        },
        filename: (req, file, cb) => {
          const uniqueId = randomUUID();
          cb(null, file.fieldname + '-' + uniqueId + extname(file.originalname));
        },
      }),
      limits: {
        fileSize: 2000000, 
        files: 1, 
      },
      fileFilter: (req, file, cb) => {
        const excelRegex = /\.(xls|xlsx)$/;
        if (!excelRegex.exec(file.originalname)) {
          return cb(new BadRequestException('Only Excel files are allowed!'), false);
        }
        cb(null, true);
      },
    }),
  )
  async uploadFile(@Req() request: any, @UploadedFile() file: any): Promise<StandardResponse<any>> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    
    console.log('✅ Uploaded file path:', file.path);
    return this.excelHandlingService.parseExcel(file.path);
  }
}