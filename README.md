# Barbearia API - Spring Boot

API REST para serviços, barbeiros, clientes, agenda, atendimentos e pagamentos.

## Requisitos

- JDK 21 ou superior
- Maven Wrapper incluído no projeto
- PostgreSQL separado para desenvolvimento/testes
- Node.js apenas para executar o frontend

## Banco local vazio

Os arquivos `backend/src/main/resources/schema.sql` e `data.sql` criam automaticamente 10 tabelas públicas e dados fictícios de teste.

Copie `.env.example` para `.env` e configure um banco separado. No Windows, exporte as variáveis no PowerShell:

```powershell
$env:SPRING_DATASOURCE_URL='jdbc:postgresql://localhost:55432/barbearia?sslmode=disable'
$env:SPRING_DATASOURCE_USERNAME='barbearia'
$env:SPRING_DATASOURCE_PASSWORD='sua-senha'
$env:SPRING_SQL_INIT_MODE='always'
$env:SUPABASE_URL='https://SEU-PROJETO.supabase.co'
$env:SUPABASE_ANON_KEY='sua-chave-anonima'
```

Nunca use o banco de produção para testes locais. Para criar o banco no PostgreSQL local:

```sql
CREATE USER barbearia WITH PASSWORD 'sua-senha';
CREATE DATABASE barbearia OWNER barbearia;
```

Execute:

```powershell
./mvnw.cmd spring-boot:run
```

A API sobe em `http://localhost:8080`.

## Inicialização SQL

- `schema.sql`: cria tabelas, chaves, índices e restrições.
- `data.sql`: insere dados fictícios idempotentes.
- `spring.sql.init.mode=always`: executa a inicialização em toda partida.
- `SPRING_SQL_INIT_MODE=never`: desativa a inicialização.

Ambos os arquivos podem ser executados novamente sem duplicar os dados fixos.

## Autenticação

Algumas rotas são públicas, entre elas:

- `GET /servicos/**`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/cadastro/**`
- `GET /agendamentos/disponibilidade`
- Swagger em `/swagger-ui.html`

Rotas protegidas exigem:

```http
Authorization: Bearer SEU_ACCESS_TOKEN
```

Os usuários do Supabase precisam ter perfil correspondente em `public.perfis` e registro em `clientes` ou `barbeiros`. Em testes locais sem Supabase Auth, use somente as rotas públicas ou configure um projeto Auth separado.

## Endpoints principais

- Serviços: CRUD em `/servicos`
- Barbeiros: CRUD e vínculo com serviços em `/barbeiros`
- Clientes: consulta e atualização em `/clientes`
- Agenda: disponibilidade e agendamentos em `/agendamentos`
- Horários e bloqueios em `/barbeiros/{id}/horarios` e `/barbeiros/{id}/bloqueios`
- Atendimentos em `/agendamentos/{id}/atendimento`
- Pagamentos em `/agendamentos/{id}/pagamentos`
- Relatórios em `/relatorios/**`
- Estatísticas em `/estatisticas`

Use `requisicoes.http` no IntelliJ IDEA ou com a extensão REST Client no VS Code.

## Decisões

- PostgreSQL é a fonte de dados da aplicação; não é usado armazenamento em memória.
- Supabase Auth valida login e tokens, mas os papéis são definidos em `public.perfis`.
- Credenciais nunca ficam fixadas no repositório; elas são variáveis de ambiente.
- O ambiente padrão aponta para PostgreSQL local, não para Supabase de produção.
- SQL de inicialização é idempotente e os dados são exclusivamente fictícios.

## Limites atuais

- Autenticação Supabase não pode ser simulada apenas com `auth.users` local; um banco local precisa de um projeto Supabase separado ou usuários compatíveis com Auth.
- Rotas administrativas e de barbeiro exigem token válido e perfil com papel permitido.

## Equipe

Elisio, Alessandra, Cintia e Ana Claudia.

## Histórico de Git

Não commite credenciais. A branch de entrega será criada separadamente a partir da equipe: `spring_av2`.
