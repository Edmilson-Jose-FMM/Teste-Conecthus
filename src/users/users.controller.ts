import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
} from '@nestjs/swagger';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import { PaginatedUsersDto } from './dto/paginated-users.dto';
import { User } from './entities/user.entity';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // ─── CREATE ──────────────────────────────────────────────────────────────────

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Criar novo usuário',
    description:
      'Cria um novo usuário no sistema. O campo senha é armazenado com hash bcrypt e nunca é retornado nas respostas.',
  })
  @ApiCreatedResponse({
    description: 'Usuário criado com sucesso.',
    type: User,
  })
  @ApiBadRequestResponse({
    description:
      'Dados inválidos. Verifique as regras de validação de cada campo.',
    schema: {
      example: {
        statusCode: 400,
        message: [
          'O nome deve conter apenas letras e espaços.',
          'Informe um endereço de e-mail válido.',
          'A matrícula deve conter apenas números.',
          'A senha deve conter exatamente 6 caracteres alfanuméricos.',
        ],
        error: 'Bad Request',
      },
    },
  })
  @ApiConflictResponse({
    description: 'E-mail ou matrícula já cadastrado no sistema.',
    schema: {
      example: {
        statusCode: 409,
        message: 'Já existe um usuário cadastrado com o e-mail "email@ex.com".',
        error: 'Conflict',
      },
    },
  })
  create(@Body() createUserDto: CreateUserDto): Promise<User> {
    return this.usersService.create(createUserDto);
  }

  // ─── READ ALL (paginated) ─────────────────────────────────────────────────────

  @Get()
  @ApiOperation({
    summary: 'Listar usuários com paginação e filtro por nome',
    description:
      'Retorna uma lista paginada de usuários. Use o parâmetro `name` para buscar por nome (busca parcial, sem diferenciação de maiúsculas/minúsculas).',
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de usuários retornada com sucesso.',
    type: PaginatedUsersDto,
  })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiQuery({
    name: 'name',
    required: false,
    example: 'João',
    description: 'Filtrar por nome (busca parcial)',
  })
  findAll(@Query() query: PaginationQueryDto): Promise<PaginatedUsersDto> {
    return this.usersService.findAll(query);
  }

  // ─── READ ONE ─────────────────────────────────────────────────────────────────

  @Get(':id')
  @ApiOperation({ summary: 'Buscar usuário por ID' })
  @ApiParam({ name: 'id', description: 'ID do usuário', example: 1 })
  @ApiResponse({
    status: 200,
    description: 'Usuário encontrado com sucesso.',
    type: User,
  })
  @ApiNotFoundResponse({
    description: 'Usuário não encontrado.',
    schema: {
      example: {
        statusCode: 404,
        message: 'Usuário com ID 99 não encontrado.',
        error: 'Not Found',
      },
    },
  })
  findOne(@Param('id', ParseIntPipe) id: number): Promise<User> {
    return this.usersService.findOne(id);
  }

  // ─── UPDATE ───────────────────────────────────────────────────────────────────

  @Patch(':id')
  @ApiOperation({
    summary: 'Atualizar usuário',
    description:
      'Atualiza parcialmente os dados de um usuário. Todos os campos são opcionais — envie apenas os que deseja alterar.',
  })
  @ApiParam({ name: 'id', description: 'ID do usuário', example: 1 })
  @ApiResponse({
    status: 200,
    description: 'Usuário atualizado com sucesso.',
    type: User,
  })
  @ApiNotFoundResponse({ description: 'Usuário não encontrado.' })
  @ApiBadRequestResponse({ description: 'Dados inválidos.' })
  @ApiConflictResponse({ description: 'E-mail ou matrícula já em uso.' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateUserDto: UpdateUserDto,
  ): Promise<User> {
    return this.usersService.update(id, updateUserDto);
  }

  // ─── DELETE ───────────────────────────────────────────────────────────────────

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Excluir usuário' })
  @ApiParam({ name: 'id', description: 'ID do usuário', example: 1 })
  @ApiResponse({
    status: 204,
    description: 'Usuário excluído com sucesso. Sem corpo na resposta.',
  })
  @ApiNotFoundResponse({ description: 'Usuário não encontrado.' })
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.usersService.remove(id);
  }
}
