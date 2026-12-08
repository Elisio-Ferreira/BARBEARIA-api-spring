# Barbearia API — Spring Boot

API REST para gerenciamento de serviços, barbeiros, clientes, agenda, atendimentos, pagamentos e relatórios.

## Objetivo do projeto

Este repositório está preparado para funcionar em dois cenários:

1. **Card 09:** clonar o projeto, configurar um PostgreSQL vazio e deixar o Spring criar o esquema e os dados fictícios.
2. **Execução com Supabase:** usar o mesmo backend conectado ao banco PostgreSQL do Supabase e aos recursos de Auth, por meio de variáveis de ambiente.

A configuração antiga do Supabase permanece somente como referência comentada em `backend/src/main/resources/application.properties`. Nenhuma senha ou chave real está escrita no repositório.

## Tecnologias

- Java 21
- Spring Boot 4.1.1
- PostgreSQL
- JDBC/JdbcTemplate
- Supabase Auth
- Maven Wrapper
- SpringDoc OpenAPI/Swagger

## Estrutura

```text
backend/src/main/java/       Codigo Java
backend/src/main/resources/  Configuracao, schema.sql e data.sql
frontend/                    Frontend React/Vite
requisicoes.http             Colecao REST para testes
.env.example                 Modelo das variaveis de ambiente
README.md                    Este documento
```

## Como clonar e rodar

### No IntelliJ IDEA

1. Abra **File > New > Project from Version Control**.
2. Informe a URL:

   ```text
   https://github.com/Elisio-Ferreira/BARBEARIA-api-spring.git
   ```

3. Selecione a pasta local e faça o checkout da branch desejada:
   - `main` para a versão integrada atual;
   - `spring_av2` para a versão específica das correções do Card 09.
4. Abra o projeto pela pasta raiz, onde estão `pom.xml`, `mvnw.cmd` e o diretório `backend`.
5. Aguarde o IntelliJ importar o projeto Maven.
6. Configure um banco PostgreSQL vazio e as variáveis descritas abaixo.
7. Abra `backend/src/main/java/br/edu/faculdade/barbearia/BarbeariaApplication.java` e execute a classe `BarbeariaApplication`.

Em **Run > Edit Configurations**, adicione em **Environment variables**:

```text
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/barbearia?sslmode=disable
SPRING_DATASOURCE_USERNAME=barbearia
SPRING_DATASOURCE_PASSWORD=defina-sua-senha
SPRING_SQL_INIT_MODE=always
PORT=8080
```

No Windows, o mesmo projeto também pode ser executado pelo terminal:

```powershell
./mvnw.cmd spring-boot:run
```

No Linux ou macOS:

```bash
./mvnw spring-boot:run
```

Após iniciar, confirme:

- API: `http://localhost:8080`
- Swagger: `http://localhost:8080/swagger-ui.html`
- Teste público rápido: `GET http://localhost:8080/servicos`

Se o banco não existir ou as credenciais estiverem incorretas, a aplicação não iniciará. A inicialização SQL não substitui a criação do banco ou do usuário PostgreSQL.

## Configuração local com banco vazio

### 1. Criar um banco separado

No PostgreSQL local, crie um banco e um usuário exclusivos para testes:

```sql
CREATE USER barbearia WITH PASSWORD 'defina-sua-senha';
CREATE DATABASE barbearia OWNER barbearia;
```

Não use o banco de produção ou de extensão para os testes do Card 09.

### 2. Configurar o ambiente

Copie `.env.example` para `.env` ou exporte os valores no IntelliJ/PowerShell:

```powershell
$env:SPRING_DATASOURCE_URL='jdbc:postgresql://localhost:5432/barbearia?sslmode=disable'
$env:SPRING_DATASOURCE_USERNAME='barbearia'
$env:SPRING_DATASOURCE_PASSWORD='defina-sua-senha'
$env:SPRING_SQL_INIT_MODE='always'
$env:PORT='8080'
```

O padrão de `application.properties` já usa essas variáveis, com valores locais seguros.

### 3. Executar

```powershell
./mvnw.cmd spring-boot:run
```

A API ficará disponível em `http://localhost:8080`. O Swagger fica em `http://localhost:8080/swagger-ui.html`.

## Inicialização automática

Na primeira execução, o Spring executa:

- `backend/src/main/resources/schema.sql`: cria as tabelas públicas, restrições e índices.
- `backend/src/main/resources/data.sql`: insere dados fictícios idempotentes.

O modo padrão é `SPRING_SQL_INIT_MODE=always`. Para desativar a inicialização:

```powershell
$env:SPRING_SQL_INIT_MODE='never'
```

Os dados fixos usam UUIDs conhecidos para facilitar os testes. Reexecutar os SQL não duplica esses registros.

As tabelas públicas atuais são:

- perfis
- clientes
- barbeiros
- servicos
- barbeiro_servicos
- horarios_trabalho
- bloqueios_agenda
- agendamentos
- atendimentos
- pagamentos

## Dados fictícios iniciais

O banco vazio recebe:

- 5 barbeiros;
- 6 clientes;
- 12 serviços;
- vínculos de barbeiros e serviços;
- horários de trabalho;
- agendamentos de exemplo;
- atendimento e pagamento de exemplo.

## Usar o Supabase

O projeto continua capaz de usar o Supabase como banco PostgreSQL e para autenticação. Configure as seguintes variáveis no ambiente do IntelliJ, terminal ou Render:

```text
SPRING_DATASOURCE_URL=jdbc:postgresql://<HOST_SUPABASE>:5432/postgres?sslmode=require
SPRING_DATASOURCE_USERNAME=<USUARIO_POSTGRES_SUPABASE>
SPRING_DATASOURCE_PASSWORD=<SENHA_POSTGRES_SUPABASE>
SPRING_SQL_INIT_MODE=never

SUPABASE_URL=https://<PROJECT_REF>.supabase.co
SUPABASE_ANON_KEY=<ANON_KEY>
```

Use `SPRING_SQL_INIT_MODE=never` no banco de produção ou extensão para não executar os dados fictícios nesse ambiente.

Os códigos comentados em `application.properties` mostram a configuração anterior do Supabase apenas como referência. Não são executados pelo Spring.

Nunca coloque senha, service role key ou dados reais de produção em arquivos versionados.

## Autenticação

Rotas públicas:

- `GET /servicos/**`
- `GET /agendamentos/disponibilidade`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/cadastro/**`
- Swagger e API Docs

As demais rotas são protegidas e precisam de um token:

```http
Authorization: Bearer <ACCESS_TOKEN>
```

O usuário autenticado precisa existir em:

- `auth.users`, no projeto Supabase;
- `public.perfis`, no banco PostgreSQL;
- `public.clientes` ou `public.barbeiros`, conforme o papel.

## Executar as requisições

Antes de abrir `requisicoes.http`:

1. Execute o backend.
2. Confirme a base `http://localhost:8080`.
3. Teste primeiro as rotas públicas.
4. Para rotas protegidas, substitua `TOKEN` pelo access token recebido em `/auth/login`.

No IntelliJ, use o ícone **Send Request** ao lado de cada chamada. No VS Code, use a extensão REST Client.

O Swagger permite consultar todos os endpoints e seus modelos em `http://localhost:8080/swagger-ui.html`.

## Testes

Execute a compilação:

```powershell
./mvnw.cmd -DskipTests package
```

Execute os testes:

```powershell
./mvnw.cmd test
```

Teste recomendado em banco vazio:

1. Crie um banco novo e vazio.
2. Configure `SPRING_DATASOURCE_*`.
3. Configure `SPRING_SQL_INIT_MODE=always`.
4. Inicie a aplicação.
5. Confirme 10 tabelas públicas.
6. Confirme os registros fictícios.
7. Execute `/servicos` e o restante de `requisicoes.http`.

## Principais endpoints

- `/servicos`: catálogo e CRUD
- `/barbeiros`: cadastro, busca e vínculo com serviços
- `/clientes`: consulta e atualização
- `/agendamentos`: disponibilidade, criação e mudanças de status
- `/barbeiros/{barbeiroId}/horarios`: horários de trabalho
- `/barbeiros/{barbeiroId}/bloqueios`: bloqueios da agenda
- `/agendamentos/{id}/atendimento`: atendimento
- `/agendamentos/{id}/pagamentos`: pagamentos
- `/relatorios/**`: relatórios
- `/estatisticas`: estatísticas administrativas
- `/auth/**`: login, refresh, cadastro e usuário atual

## Banco e segurança

- PostgreSQL é a fonte de dados da aplicação.
- Supabase Auth valida login e tokens.
- Variáveis de ambiente evitam credenciais fixadas no repositório.
- Dados fictícios não são usados no banco de produção.
- SQL de inicialização é idempotente.
- A configuração comentada não altera a conexão ativa.

## Branches

- `main`: versão integrada atual.
- `spring_av2`: branch de entrega das correções do Card 09.

Não faça merge ou push com credenciais reais. Antes de enviar, revise `.env`, `application.properties` e o histórico staged.

## Equipe

Elisio, Alessandra, Cintia e Ana Claudia.
