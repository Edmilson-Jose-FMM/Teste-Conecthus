import { ApiProperty } from '@nestjs/swagger';
import { User } from '../entities/user.entity';

export class PaginatedUsersDto {
  @ApiProperty({ type: [User], description: 'Lista de usuários' })
  data: User[];

  @ApiProperty({ example: 50, description: 'Total de registros' })
  total: number;

  @ApiProperty({ example: 1, description: 'Página atual' })
  page: number;

  @ApiProperty({ example: 10, description: 'Itens por página' })
  limit: number;

  @ApiProperty({ example: 5, description: 'Total de páginas' })
  totalPages: number;

  @ApiProperty({ example: true, description: 'Existe próxima página?' })
  hasNextPage: boolean;

  @ApiProperty({ example: false, description: 'Existe página anterior?' })
  hasPreviousPage: boolean;
}
