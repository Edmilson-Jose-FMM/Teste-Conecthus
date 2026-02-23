# User Management API

API REST para gerenciamento de usuários, desenvolvida com **NestJS**, **PostgreSQL 17** e **TypeORM**. Inclui documentação interativa via Swagger e testes unitários com cobertura de código.

---

## Tecnologias

- **NestJS 10** — framework backend
- **TypeORM 0.3** — ORM para comunicação com o banco
- **PostgreSQL 17** — banco de dados relacional
- **Swagger / OpenAPI 7** — documentação interativa da API
- **bcrypt** — hash seguro de senhas
- **class-validator** — validação de dados de entrada
- **Jest** — testes unitários

---

## Pré-requisitos

- Node.js 20+
- npm 10+
- Docker + Docker Compose **ou** PostgreSQL 17 instalado localmente

---

## Como rodar

### Com Docker (recomendado)

Sobe o banco e a API juntos com um único comando:

```bash
docker-compose up -d
```

Isso vai criar o container do PostgreSQL e buildar a imagem da API automaticamente. Aguarde alguns segundos e acesse `http://localhost:3000/api`.

Para acompanhar os logs:
```bash
docker-compose logs -f api
```

---

### Sem Docker (local)

```bash
# 1. Instale as dependências
npm install

# 2. Configure as variáveis de ambiente
# Crie um arquivo .env na raiz com o conteúdo abaixo:
PORT=3000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5433
DB_USERNAME=usuarioteste
DB_PASSWORD=teste466
DB_DATABASE=user_management

# 3. Rode em modo desenvolvimento
npm run start:dev
```

> Com `NODE_ENV=development`, o TypeORM cria as tabelas automaticamente no banco (`synchronize: true`). Não é necessário rodar nenhuma migration.

---

## Configuração do banco

| Parâmetro | Valor |
|-----------|-------|
| Host | `localhost` |
| Porta | `5433` |
| Usuário | `usuarioteste` |
| Banco | `user_management` |

> A porta **5433** é usada localmente para não conflitar com instalações existentes do PostgreSQL (que usam 5432 por padrão).

---

## Documentação da API

Com o servidor rodando, acesse o Swagger em:

```
http://localhost:3000/api/docs
```

Lá você pode visualizar todos os endpoints, os campos esperados e testar as requisições diretamente pelo navegador.

---

## Endpoints

| Método | Rota | Descrição |
|--------|------|-----------|
| `POST` | `/api/users` | Cria um novo usuário |
| `GET` | `/api/users` | Lista usuários com paginação e filtro por nome |
| `GET` | `/api/users/:id` | Busca um usuário pelo ID |
| `PATCH` | `/api/users/:id` | Atualiza parcialmente um usuário |
| `DELETE` | `/api/users/:id` | Remove um usuário |

---

## Validações dos campos

Todos os campos são obrigatórios na criação. O botão de salvar só deve ser habilitado no frontend quando todos estiverem válidos.

| Campo | Regra |
|-------|-------|
| `name` | Apenas letras e espaços (acentos permitidos). Entre 2 e 150 caracteres. |
| `email` | Formato de e-mail válido. Único no sistema. |
| `registration` | Apenas números. Único no sistema. |
| `password` | Exatamente 6 caracteres alfanuméricos (letras e números). Salvo com hash bcrypt — nunca retornado nas respostas. |

---

## Exemplos de uso

**Criar um usuário:**
```bash
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{
    "name": "João Silva",
    "email": "joao.silva@email.com",
    "registration": "123456",
    "password": "Abc123"
  }'
```

**Listar usuários com paginação e filtro por nome:**
```bash
curl "http://localhost:3000/api/users?page=1&limit=10&name=João"
```

**Buscar por ID:**
```bash
curl http://localhost:3000/api/users/1
```

**Atualizar um campo:**
```bash
curl -X PATCH http://localhost:3000/api/users/1 \
  -H "Content-Type: application/json" \
  -d '{ "name": "João Santos" }'
```

**Deletar:**
```bash
curl -X DELETE http://localhost:3000/api/users/1
```

---

## Estrutura do projeto

```
src/
├── main.ts                         # Entry point + configuração do Swagger
├── app.module.ts                   # Módulo raiz (Config, TypeORM, UsersModule)
└── users/
    ├── dto/
    │   ├── create-user.dto.ts      # Campos e validações para criação
    │   ├── update-user.dto.ts      # Mesmos campos, todos opcionais
    │   ├── pagination-query.dto.ts # Parâmetros de paginação e busca (?page, ?limit, ?name)
    │   └── paginated-users.dto.ts  # Formato da resposta paginada
    ├── entities/
    │   └── user.entity.ts          # Entidade TypeORM com hash automático de senha
    ├── users.controller.ts         # Rotas REST e decorators do Swagger
    ├── users.service.ts            # Regras de negócio
    ├── users.module.ts             # Módulo NestJS
    ├── users.service.spec.ts       # Testes unitários do service
    └── users.controller.spec.ts    # Testes unitários do controller
```

---

## Testes

```bash
# Roda todos os testes
npm run test

# Mostra a cobertura de código
npm run test:cov

# Modo watch (re-roda ao salvar)
npm run test:watch
```

A cobertura atual atinge **100%** em `users.controller.ts` e `users.service.ts`.

---

## Scripts disponíveis

| Script | O que faz |
|--------|-----------|
| `npm run start:dev` | Inicia em modo desenvolvimento com hot-reload |
| `npm run start:prod` | Inicia a versão buildada para produção |
| `npm run build` | Gera o build de produção em `/dist` |
| `npm run test` | Roda os testes unitários |
| `npm run test:cov` | Roda os testes e exibe a cobertura |
| `npm run lint` | Analisa e corrige o estilo do código |
| `npm run format` | Formata os arquivos com Prettier |

---

## Segurança

- A senha **nunca é retornada** em nenhuma resposta (`select: false` na coluna)
- O hash bcrypt é gerado **automaticamente** antes de cada `INSERT` ou `UPDATE`
- Campos desconhecidos no body são **rejeitados** automaticamente (whitelist ativo no ValidationPipe)
- **CORS** habilitado para todas as origens — ajuste em `src/main.ts` conforme o ambiente