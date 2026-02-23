import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { ILike } from 'typeorm';
import { UsersService } from './users.service';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';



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

const makeCreateDto = (overrides: Partial<CreateUserDto> = {}): CreateUserDto =>
  ({
    name: 'João Silva',
    email: 'joao@email.com',
    registration: '12345',
    password: 'Abc123',
    ...overrides,
  });


const mockRepository = () => ({
  create: jest.fn(),
  save: jest.fn(),
  findOne: jest.fn(),
  findAndCount: jest.fn(),
  remove: jest.fn(),
});


describe('UsersService', () => {
  let service: UsersService;
  let repo: ReturnType<typeof mockRepository>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useFactory: mockRepository },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    repo = module.get(getRepositoryToken(User));
  });

  afterEach(() => jest.clearAllMocks());


  describe('create()', () => {
    it('deve criar um usuário com sucesso', async () => {
      const dto = makeCreateDto();
      const user = makeUser();

      repo.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null);
      repo.create.mockReturnValue(user);
      repo.save.mockResolvedValue(user);

      const result = await service.create(dto);

      expect(repo.create).toHaveBeenCalledWith(dto);
      expect(repo.save).toHaveBeenCalledWith(user);
      expect(result).toEqual(user);
    });

    it('deve lançar ConflictException se o e-mail já estiver em uso', async () => {
      const dto = makeCreateDto();
      repo.findOne.mockResolvedValueOnce(makeUser());

      await expect(service.create(dto)).rejects.toThrow(ConflictException);

      repo.findOne.mockResolvedValueOnce(makeUser());

      await expect(service.create(dto)).rejects.toThrow(
        `Já existe um usuário cadastrado com o e-mail "${dto.email}".`,
      );
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('deve lançar ConflictException se a matrícula já estiver em uso', async () => {
      const dto = makeCreateDto();

      repo.findOne
        .mockResolvedValueOnce(null)   
        .mockResolvedValueOnce(makeUser()); 

      await expect(service.create(dto)).rejects.toThrow(ConflictException);

      repo.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(makeUser());

      await expect(service.create(dto)).rejects.toThrow(
        `Já existe um usuário cadastrado com a matrícula "${dto.registration}".`,
      );
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('deve verificar e-mail antes da matrícula e parar no primeiro conflito', async () => {
      const dto = makeCreateDto();
      repo.findOne.mockResolvedValueOnce(makeUser());

      await expect(service.create(dto)).rejects.toThrow(ConflictException);
      expect(repo.findOne).toHaveBeenCalledTimes(1);
    });
  });


  describe('findAll()', () => {
    it('deve retornar lista paginada com valores padrão', async () => {
      const users = [makeUser(), makeUser({ id: 2, email: 'a@b.com', registration: '99' })];
      repo.findAndCount.mockResolvedValue([users, 2]);

      const result = await service.findAll({});

      expect(repo.findAndCount).toHaveBeenCalledWith({
        where: {},
        order: { createdAt: 'DESC' },
        skip: 0,
        take: 10,
      });
      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
      expect(result.totalPages).toBe(1);
      expect(result.hasNextPage).toBe(false);
      expect(result.hasPreviousPage).toBe(false);
    });

    it('deve aplicar filtro por nome usando ILike', async () => {
      repo.findAndCount.mockResolvedValue([[makeUser()], 1]);

      await service.findAll({ name: 'João' });

      expect(repo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ where: { name: ILike('%João%') } }),
      );
    });

    it('deve calcular paginação corretamente para página 2 com limit 5', async () => {
      const users = Array.from({ length: 5 }, (_, i) =>
        makeUser({ id: i + 6, email: `u${i}@x.com`, registration: `${i}` }),
      );
      repo.findAndCount.mockResolvedValue([users, 12]);

      const query: PaginationQueryDto = { page: 2, limit: 5 };
      const result = await service.findAll(query);

      expect(repo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 5, take: 5 }),
      );
      expect(result.totalPages).toBe(3);
      expect(result.hasNextPage).toBe(true);
      expect(result.hasPreviousPage).toBe(true);
    });

    it('deve retornar hasNextPage=false na última página', async () => {
      repo.findAndCount.mockResolvedValue([[makeUser()], 3]);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.hasNextPage).toBe(false);
    });

    it('deve retornar lista vazia quando não há usuários', async () => {
      repo.findAndCount.mockResolvedValue([[], 0]);

      const result = await service.findAll({});

      expect(result.data).toHaveLength(0);
      expect(result.total).toBe(0);
      expect(result.totalPages).toBe(0);
    });

    it('deve buscar sem filtro de nome quando name não for fornecido', async () => {
      repo.findAndCount.mockResolvedValue([[], 0]);

      await service.findAll({ page: 1, limit: 10 });

      expect(repo.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ where: {} }),
      );
    });
  });


  describe('findOne()', () => {
    it('deve retornar um usuário existente', async () => {
      const user = makeUser();
      repo.findOne.mockResolvedValue(user);

      const result = await service.findOne(1);

      expect(repo.findOne).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(result).toEqual(user);
    });

    it('deve lançar NotFoundException para ID inexistente', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
      await expect(service.findOne(99)).rejects.toThrow(
        'Usuário com ID 99 não encontrado.',
      );
    });
  });


  describe('update()', () => {
    it('deve atualizar nome sem verificar unicidade de e-mail/matrícula', async () => {
      const user = makeUser();
      const dto: UpdateUserDto = { name: 'Maria Santos' };

      repo.findOne.mockResolvedValue(user);
      repo.save.mockResolvedValue({ ...user, ...dto });

      const result = await service.update(1, dto);

      expect(result.name).toBe('Maria Santos');
      expect(repo.save).toHaveBeenCalledTimes(1);
      expect(repo.findOne).toHaveBeenCalledTimes(1);
    });

    it('deve verificar unicidade se o e-mail for alterado', async () => {
      const user = makeUser();
      const dto: UpdateUserDto = { email: 'novo@email.com' };

      repo.findOne
        .mockResolvedValueOnce(user)
        .mockResolvedValueOnce(null);
      repo.save.mockResolvedValue({ ...user, ...dto });

      await service.update(1, dto);

      expect(repo.findOne).toHaveBeenCalledTimes(2);
    });

    it('deve lançar ConflictException se novo e-mail já estiver em uso', async () => {
      const user = makeUser();
      const outroUser = makeUser({ id: 2, email: 'novo@email.com' });
      const dto: UpdateUserDto = { email: 'novo@email.com' };

      repo.findOne
        .mockResolvedValueOnce(user)
        .mockResolvedValueOnce(outroUser);

      await expect(service.update(1, dto)).rejects.toThrow(ConflictException);
    });

    it('não deve verificar unicidade de e-mail se for o mesmo e-mail do usuário', async () => {
      const user = makeUser();
      const dto: UpdateUserDto = { email: user.email };

      repo.findOne.mockResolvedValue(user);
      repo.save.mockResolvedValue(user);

      await service.update(1, dto);

      expect(repo.findOne).toHaveBeenCalledTimes(1);
    });

    it('deve verificar unicidade se a matrícula for alterada', async () => {
      const user = makeUser();
      const dto: UpdateUserDto = { registration: '99999' };

      repo.findOne
        .mockResolvedValueOnce(user)
        .mockResolvedValueOnce(null);
      repo.save.mockResolvedValue({ ...user, ...dto });

      await service.update(1, dto);

      expect(repo.findOne).toHaveBeenCalledTimes(2);
    });

    it('não deve verificar unicidade de matrícula se for a mesma matrícula do usuário', async () => {
      const user = makeUser();
      const dto: UpdateUserDto = { registration: user.registration };

      repo.findOne.mockResolvedValue(user);
      repo.save.mockResolvedValue(user);

      await service.update(1, dto);

      expect(repo.findOne).toHaveBeenCalledTimes(1);
    });

    it('deve re-criar entidade para re-hash quando a senha for atualizada', async () => {
      const user = makeUser();
      const dto: UpdateUserDto = { password: 'Xyz789' };
      const updatedUser = makeUser({ password: '$2b$10$novoHash' });

      repo.findOne.mockResolvedValue(user);
      repo.create.mockReturnValue(updatedUser);
      repo.save.mockResolvedValue(updatedUser);

      const result = await service.update(1, dto);

      expect(repo.create).toHaveBeenCalledWith({ ...user, ...dto });
      expect(repo.save).toHaveBeenCalledWith(updatedUser);
      expect(result).toEqual(updatedUser);
    });

    it('deve lançar NotFoundException se usuário não existir', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.update(99, { name: 'Teste' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });


  describe('remove()', () => {
    it('deve remover um usuário existente', async () => {
      const user = makeUser();
      repo.findOne.mockResolvedValue(user);
      repo.remove.mockResolvedValue(undefined);

      await service.remove(1);

      expect(repo.findOne).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(repo.remove).toHaveBeenCalledWith(user);
    });

    it('deve lançar NotFoundException se usuário não existir', async () => {
      repo.findOne.mockResolvedValue(null);

      await expect(service.remove(99)).rejects.toThrow(NotFoundException);
      await expect(service.remove(99)).rejects.toThrow(
        'Usuário com ID 99 não encontrado.',
      );
      expect(repo.remove).not.toHaveBeenCalled();
    });

    it('deve retornar void após remoção bem-sucedida', async () => {
      repo.findOne.mockResolvedValue(makeUser());
      repo.remove.mockResolvedValue(undefined);

      const result = await service.remove(1);

      expect(result).toBeUndefined();
    });
  });
});
