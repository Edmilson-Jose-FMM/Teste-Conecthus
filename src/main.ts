import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');

  app.enableCors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('User Management API')
    .setDescription(
      `
## API RESTful para Gerenciamento de Usuários

Esta API fornece endpoints completos para operações CRUD de usuários.

### Funcionalidades
- **Criar** novos usuários com validação de dados
- **Listar** usuários com paginação e busca por nome
- **Buscar** usuário por ID
- **Atualizar** dados de usuários existentes
- **Excluir** usuários do sistema

### Regras de Negócio
- **Nome**: Apenas letras (sem números ou caracteres especiais)
- **Email**: Formato de e-mail válido e único no sistema
- **Matrícula**: Apenas números e único no sistema
- **Senha**: Alfanumérica com exatamente 6 caracteres (armazenada com hash bcrypt)
    `,
    )
    .setVersion('1.0')
    .addTag('users', 'Operações de gerenciamento de usuários')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
    customSiteTitle: 'User Management API - Docs',
  });

  const port = process.env.PORT || 3000;
  await app.listen(port);

  console.log(`🚀 Application is running on: http://localhost:${port}/api`);
  console.log(`📚 Swagger docs available at: http://localhost:${port}/api/docs`);
}

bootstrap();
