import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { EventEmitter } from 'events';

EventEmitter.defaultMaxListeners = 1000;

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useWebSocketAdapter(new IoAdapter(app));

  
  app.useGlobalPipes(new ValidationPipe());  // Enable global validation pipes

  // Configure CORS with explicit options
  app.enableCors({
    origin: 'http://localhost:5173', // Your frontend origin
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD'], // Allowed methods
    allowedHeaders: ['Authorization', 'Content-Type'], // Headers used in your requests
    credentials: true, // Support credentials (e.g., Authorization header)
    maxAge: 86400, // Cache preflight response for 24 hours
  });

  // Set up Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('Mu Stack')
    .setDescription('API Documentation for our E learning Platform Mu-Stack')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  // Start the server
  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`Server running on http://localhost:${port}`);
}
bootstrap();