import { Body, Controller, HttpCode, HttpStatus, BadRequestException, Post} from '@nestjs/common';
import { AuthService } from './auth.service';
import { ApiTags } from '@nestjs/swagger';
import { ValidationService } from 'src/validations/validation.service';

@ApiTags("Login")
@Controller('auth')
export class AuthController {
    constructor(
        private readonly authService: AuthService,
        private readonly validationService: ValidationService
    ) 
    {}

    
    @HttpCode(HttpStatus.OK)
    @Post('login')
    login(@Body() input : { email: string; password: string }){
        
                // Validate email format
                try{
                    const emailValidation = this.validationService.validateEmail(input.email);
                if (!emailValidation.valid) {
                    console.log("invalid emailID");
                    throw new BadRequestException(emailValidation.message);
                }
                // Validate encrypted password (basic check before decrypting)
                if (!input.password || typeof input.password !== 'string' || input.password.trim() === '') {
                    throw new BadRequestException('Password is required and must be a non-empty string.');
                }
                return this.authService.authenticate(input)
                }
                catch(error){
                    console.error(error)
                    throw error;
                }
                
            
    }
}
