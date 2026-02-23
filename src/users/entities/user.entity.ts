import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  BeforeInsert,
  BeforeUpdate,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import * as bcrypt from 'bcrypt';

@Entity('users')
export class User {
  @ApiProperty({
    example: 1,
    description: 'Identificador único do usuário',
  })
  @PrimaryGeneratedColumn()
  id: number;

  @ApiProperty({
    example: 'João Silva',
    description: 'Nome completo do usuário (apenas letras)',
  })
  @Column({ length: 150 })
  name: string;

  @ApiProperty({
    example: 'joao.silva@email.com',
    description: 'Endereço de e-mail único do usuário',
  })
  @Column({ unique: true, length: 255 })
  email: string;

  @ApiProperty({
    example: '123456',
    description: 'Matrícula numérica única do usuário',
  })
  @Column({ unique: true, length: 50 })
  registration: string;

  @Column({ length: 255, select: false })
  password: string;

  @ApiProperty({
    example: '2024-01-01T00:00:00.000Z',
    description: 'Data de criação do registro',
  })
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ApiProperty({
    example: '2024-01-01T00:00:00.000Z',
    description: 'Data da última atualização do registro',
  })
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @BeforeInsert()
  @BeforeUpdate()
  async hashPassword() {
    if (this.password) {
      const salt = await bcrypt.genSalt(10);
      this.password = await bcrypt.hash(this.password, salt);
    }
  }
}
