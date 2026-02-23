import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateUserDto {
  @ApiProperty({
    example: 'João Silva',
    description: 'Nome completo do usuário. Aceita apenas letras e espaços.',
    minLength: 2,
    maxLength: 150,
  })
  @IsNotEmpty({ message: 'O nome é obrigatório.' })
  @IsString()
  @Matches(/^[a-zA-ZÀ-ÿ\s]+$/, {
    message: 'O nome deve conter apenas letras e espaços.',
  })
  @MinLength(2, { message: 'O nome deve ter pelo menos 2 caracteres.' })
  @MaxLength(150, { message: 'O nome deve ter no máximo 150 caracteres.' })
  name: string;

  @ApiProperty({
    example: 'joao.silva@email.com',
    description: 'Endereço de e-mail válido e único no sistema.',
  })
  @IsNotEmpty({ message: 'O e-mail é obrigatório.' })
  @IsEmail({}, { message: 'Informe um endereço de e-mail válido.' })
  @MaxLength(255, { message: 'O e-mail deve ter no máximo 255 caracteres.' })
  email: string;

  @ApiProperty({
    example: '123456',
    description: 'Matrícula numérica única. Aceita apenas números.',
  })
  @IsNotEmpty({ message: 'A matrícula é obrigatória.' })
  @IsString()
  @Matches(/^\d+$/, {
    message: 'A matrícula deve conter apenas números.',
  })
  @MaxLength(50, { message: 'A matrícula deve ter no máximo 50 caracteres.' })
  registration: string;

  @ApiProperty({
    example: 'Abc123',
    description:
      'Senha alfanumérica com exatamente 6 caracteres (letras e números).',
    minLength: 6,
    maxLength: 6,
  })
  @IsNotEmpty({ message: 'A senha é obrigatória.' })
  @IsString()
  @MinLength(6, { message: 'A senha deve ter exatamente 6 caracteres.' })
  @MaxLength(6, { message: 'A senha deve ter exatamente 6 caracteres.' })
  @Matches(/^[a-zA-Z0-9]{6}$/, {
    message:
      'A senha deve conter exatamente 6 caracteres alfanuméricos (letras e números).',
  })
  password: string;
}
