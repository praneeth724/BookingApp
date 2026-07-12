import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // Prefix all routes with /api.
  app.setGlobalPrefix('api');

  app.enableCors();

  // Global validation: strips unknown props, rejects extras, and auto-transforms
  // primitive query/param types (e.g. numeric pagination values).
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Consistent error envelope for every thrown exception.
  app.useGlobalFilters(new AllExceptionsFilter());

  const port = configService.get<number>('PORT') || 3000;
  await app.listen(port);

  // eslint-disable-next-line no-console
  console.log(`🚀 Application running on http://localhost:${port}/api`);
}

bootstrap();
