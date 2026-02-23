import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PaginationQueryDto } from './dto/pagination-query.dto';
import { PaginatedUsersDto } from './dto/paginated-users.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    await this.checkEmailUniqueness(createUserDto.email);
    await this.checkRegistrationUniqueness(createUserDto.registration);

    const user = this.usersRepository.create(createUserDto);
    return this.usersRepository.save(user);
  }

  async findAll(query: PaginationQueryDto): Promise<PaginatedUsersDto> {
    const { page = 1, limit = 10, name } = query;
    const skip = (page - 1) * limit;

    const whereClause = name ? { name: ILike(`%${name}%`) } : {};

    const [data, total] = await this.usersRepository.findAndCount({
      where: whereClause,
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    const totalPages = Math.ceil(total / limit);

    return {
      data,
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    };
  }

  async findOne(id: number): Promise<User> {
    const user = await this.usersRepository.findOne({ where: { id } });

    if (!user) {
      throw new NotFoundException(`Usuário com ID ${id} não encontrado.`);
    }

    return user;
  }

  async update(id: number, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);

    if (updateUserDto.email && updateUserDto.email !== user.email) {
      await this.checkEmailUniqueness(updateUserDto.email);
    }

    if (
      updateUserDto.registration &&
      updateUserDto.registration !== user.registration
    ) {
      await this.checkRegistrationUniqueness(updateUserDto.registration);
    }

    // If password is being updated, it must be re-hashed via entity hook
    if (updateUserDto.password) {
      const userToUpdate = this.usersRepository.create({
        ...user,
        ...updateUserDto,
      });
      return this.usersRepository.save(userToUpdate);
    }

    Object.assign(user, updateUserDto);
    return this.usersRepository.save(user);
  }

  async remove(id: number): Promise<void> {
    const user = await this.findOne(id);
    await this.usersRepository.remove(user);
  }

  private async checkEmailUniqueness(email: string): Promise<void> {
    const existing = await this.usersRepository.findOne({ where: { email } });
    if (existing) {
      throw new ConflictException(
        `Já existe um usuário cadastrado com o e-mail "${email}".`,
      );
    }
  }

  private async checkRegistrationUniqueness(
    registration: string,
  ): Promise<void> {
    const existing = await this.usersRepository.findOne({
      where: { registration },
    });
    if (existing) {
      throw new ConflictException(
        `Já existe um usuário cadastrado com a matrícula "${registration}".`,
      );
    }
  }
}
