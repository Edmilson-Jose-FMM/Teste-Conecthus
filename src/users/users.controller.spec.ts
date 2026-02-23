import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PaginatedUsersDto } from './dto/paginated-users.dto';


const makeUser = (overrides: Partial<User> = {}): User =>
  ({
    id: 1,
    name: 'João Silva',
    email: 'joao@email.com',
    registration: '12345',
    password: '$2b$10$hashedpassword',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    hashPassword: jest.fn(),
    ...overrides,
  }) as User;

const makePaginatedResult = (users: User[], total = users.length): PaginatedUsersDto => ({
  data: users,
  total,
  page: 1,
  limit: 10,
  totalPages: Math.ceil(total / 10),
  hasNextPage: false,
  hasPreviousPage: false,
});


const mockUsersService = () => ({
  create: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
});


describe('UsersController', () => {
  let controller: UsersController;
  let service: ReturnType<typeof mockUsersService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        { provide: UsersService, useFactory: mockUsersService },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
    service = module.get(UsersService);
  });

  afterEach(() => jest.clearAllMocks());


  describe('create()', () => {
    const dto: CreateUserDto = {
      name: 'João Silva',
      email: 'joao@email.com',
      registration: '12345',
      password: 'Abc123',
    };

    it('deve chamar UsersService.create com o DTO correto', async () => {
      const user = makeUser();
      service.create.mockResolvedValue(user);

      const result = await controller.create(dto);

      expect(service.create).toHaveBeenCalledWith(dto);
      expect(service.create).toHaveBeenCalledTimes(1);
      expect(result).toEqual(user);
    });

    it('deve retornar o usuário criado pelo service', async () => {
      const user = makeUser({ id: 5, name: dto.name });
      service.create.mockResolvedValue(user);

      const result = await controller.create(dto);

      expect(result.id).toBe(5);
      expect(result.name).toBe(dto.name);
    });

    it('deve propagar ConflictException do service (e-mail duplicado)', async () => {
      service.create.mockRejectedValue(
        new ConflictException(`Já existe um usuário cadastrado com o e-mail "${dto.email}".`),
      );

      await expect(controller.create(dto)).rejects.toThrow(ConflictException);
    });

    it('deve propagar ConflictException do service (matrícula duplicada)', async () => {
      service.create.mockRejectedValue(
        new ConflictException(`Já existe um usuário cadastrado com a matrícula "${dto.registration}".`),
      );

      await expect(controller.create(dto)).rejects.toThrow(ConflictException);
    });
  });


  describe('findAll()', () => {
    it('deve chamar UsersService.findAll com os query params', async () => {
      const paginated = makePaginatedResult([makeUser()]);
      service.findAll.mockResolvedValue(paginated);

      const query = { page: 1, limit: 10 };
      const result = await controller.findAll(query);

      expect(service.findAll).toHaveBeenCalledWith(query);
      expect(result).toEqual(paginated);
    });

    it('deve passar filtro de nome para o service', async () => {
      const paginated = makePaginatedResult([makeUser()]);
      service.findAll.mockResolvedValue(paginated);

      const query = { page: 1, limit: 10, name: 'João' };
      await controller.findAll(query);

      expect(service.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'João' }),
      );
    });

    it('deve retornar resultado paginado com estrutura correta', async () => {
      const users = [makeUser(), makeUser({ id: 2, email: 'b@b.com', registration: '2' })];
      const paginated = makePaginatedResult(users, 20);
      service.findAll.mockResolvedValue(paginated);

      const result = await controller.findAll({ page: 1, limit: 2 });

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(20);
      expect(result.totalPages).toBe(2);
    });

    it('deve retornar lista vazia quando não há usuários', async () => {
      service.findAll.mockResolvedValue(makePaginatedResult([], 0));

      const result = await controller.findAll({});

      expect(result.data).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });


  describe('findOne()', () => {
    it('deve chamar UsersService.findOne com o ID correto', async () => {
      const user = makeUser();
      service.findOne.mockResolvedValue(user);

      const result = await controller.findOne(1);

      expect(service.findOne).toHaveBeenCalledWith(1);
      expect(result).toEqual(user);
    });

    it('deve propagar NotFoundException do service', async () => {
      service.findOne.mockRejectedValue(
        new NotFoundException('Usuário com ID 99 não encontrado.'),
      );

      await expect(controller.findOne(99)).rejects.toThrow(NotFoundException);
      await expect(controller.findOne(99)).rejects.toThrow(
        'Usuário com ID 99 não encontrado.',
      );
    });

    it('deve retornar o usuário correto quando existir', async () => {
      const user = makeUser({ id: 7, name: 'Maria Oliveira' });
      service.findOne.mockResolvedValue(user);

      const result = await controller.findOne(7);

      expect(result.id).toBe(7);
      expect(result.name).toBe('Maria Oliveira');
    });
  });


  describe('update()', () => {
    it('deve chamar UsersService.update com ID e DTO corretos', async () => {
      const dto: UpdateUserDto = { name: 'Novo Nome' };
      const updated = makeUser({ name: 'Novo Nome' });
      service.update.mockResolvedValue(updated);

      const result = await controller.update(1, dto);

      expect(service.update).toHaveBeenCalledWith(1, dto);
      expect(result.name).toBe('Novo Nome');
    });

    it('deve propagar NotFoundException do service', async () => {
      service.update.mockRejectedValue(
        new NotFoundException('Usuário com ID 99 não encontrado.'),
      );

      await expect(controller.update(99, { name: 'Teste' })).rejects.toThrow(
        NotFoundException,
      );
    });

    it('deve propagar ConflictException quando e-mail já em uso', async () => {
      service.update.mockRejectedValue(
        new ConflictException('Já existe um usuário cadastrado com o e-mail "x@x.com".'),
      );

      await expect(controller.update(1, { email: 'x@x.com' })).rejects.toThrow(
        ConflictException,
      );
    });

    it('deve suportar atualização parcial (apenas um campo)', async () => {
      const dto: UpdateUserDto = { name: 'Apenas Nome' };
      service.update.mockResolvedValue(makeUser({ name: 'Apenas Nome' }));

      await controller.update(1, dto);

      expect(service.update).toHaveBeenCalledWith(1, { name: 'Apenas Nome' });
    });
  });


  describe('remove()', () => {
    it('deve chamar UsersService.remove com o ID correto', async () => {
      service.remove.mockResolvedValue(undefined);

      await controller.remove(1);

      expect(service.remove).toHaveBeenCalledWith(1);
      expect(service.remove).toHaveBeenCalledTimes(1);
    });

    it('deve retornar void após remoção bem-sucedida', async () => {
      service.remove.mockResolvedValue(undefined);

      const result = await controller.remove(1);

      expect(result).toBeUndefined();
    });

    it('deve propagar NotFoundException do service', async () => {
      service.remove.mockRejectedValue(
        new NotFoundException('Usuário com ID 99 não encontrado.'),
      );

      await expect(controller.remove(99)).rejects.toThrow(NotFoundException);
      await expect(controller.remove(99)).rejects.toThrow(
        'Usuário com ID 99 não encontrado.',
      );
    });
  });
});
