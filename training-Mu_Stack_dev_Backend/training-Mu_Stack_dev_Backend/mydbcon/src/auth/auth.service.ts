import {
    Injectable,
    NotFoundException,
    UnauthorizedException,
    BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EmployeeService } from 'src/user-details/employee.service';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { UserRoleMapping } from 'src/user-role-mapping/entity/employee-role.entity';
import { JwtService } from '@nestjs/jwt';
import { RolesService } from 'src/roles-lookup/roles.service';
import * as CryptoJS from 'crypto-js';
import { ConfigService } from '@nestjs/config';
import { ValidationService } from '../validations/validation.service';

type credentials = { email: string; password: string };

@Injectable()
export class AuthService {
     private readonly secretKey: string;
    constructor(
        private readonly configService:ConfigService,
        @InjectRepository(UserRoleMapping)
        private readonly employeeRoleRepository: Repository<UserRoleMapping>,
        private readonly employeeService: EmployeeService,
        private readonly rolesService: RolesService,
        private readonly jwtService: JwtService,
        private readonly validationService: ValidationService
    ) {
        const key = this.configService.get<string>('AES_SECRET_KEY');
        if (!key) {
        throw new Error('AES_SECRET_KEY is not defined in .env');
        }
        this.secretKey = key;
    }

    decryptPassword(encryptedPassword: string): string {
        const bytes = CryptoJS.AES.decrypt(encryptedPassword, this.secretKey);
        const decryptedPassword = bytes.toString(CryptoJS.enc.Utf8);
        return decryptedPassword;
    }

    async validateUser(input: credentials) {       

        // console.log(input.email)
            const user = await this.employeeService.getByEmail(input.email);
            // console.log(user)
            const password = this.decryptPassword(input.password);

            // Validate decrypted password format
            const passwordValidation = this.validationService.validatePassword(password);
            if (!passwordValidation.valid) {
                throw new BadRequestException(passwordValidation.message);
            }

            const isPasswordValid = await bcrypt.compare(password, user.password);
            if (!isPasswordValid) {
                throw new UnauthorizedException('Invalid email or password');
            }

            const employeeRole = await this.employeeRoleRepository.findOne({
                where: { fk_user_id: user.pk_user_id },
                relations: ['userDetails', 'role'],
            });

            if (!employeeRole) {
                throw new NotFoundException('Role not found');
            }

            const functions= await this.rolesService.findOne(employeeRole.role.pk_role_id)

            if (!user.is_active) {
                return { isBlocked: true };
            }
        
            return {
                userID: user.pk_user_id,
                employeeID: user.employee_id,
                employeeName: user.employee_name,
                email: user.email,
                isActive: user.is_active,
                role: employeeRole.role.role_name,
                roleID: employeeRole.role.pk_role_id,
                functions: functions.functions,
            };
    }

    async authenticate(input: credentials) {
        try {
            const user = await this.validateUser(input);

            if (user.isBlocked) {
               throw new BadRequestException("Your Account is Blocked. Please contact the Admin!!");
            }
    
            const accessToken = await this.jwtService.signAsync(user);
    
            return {
                message: 'You are Successfully Logged In',
                responseBody: {
                    ...user,
                    accessToken,
                },
            };
        } catch (error) {
            console.error(error)
            throw error;
        }
    }
}
