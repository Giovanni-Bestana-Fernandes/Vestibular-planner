# Trilha — ASP.NET Core MVC

Migração do app "Trilha" (React/TanStack Start + Supabase) para **ASP.NET Core MVC puro**
(Controllers + Views Razor, sem SPA), com **Entity Framework Core** sobre **SQL Server** em
container Docker, **ASP.NET Core Identity** para autenticação e **Gemini** (Google) para as
features de IA (diagnóstico e plano de estudo).

O app React original, em `../Vestibular Path Planner`, não foi apagado e continua funcionando
de forma independente — este projeto é a nova versão, lado a lado.

## Estrutura

```
TrilhaMvc/
  docker-compose.yml        # SQL Server 2022
  src/TrilhaMvc/
    Controllers/            # Home, Account, Dashboard, Onboarding, Perfil,
                             # Diagnostico, Plano, Curso, Admin, AdminAulas
    Services/                # regras de negócio (progresso/streak, cursos,
                             # preferências, diagnóstico/plano via Gemini, admin)
    Models/Entities/         # entidades EF Core
    Models/ViewModels/       # modelos das telas
    Data/                    # ApplicationDbContext + SeedData (currículo + roles)
    Views/                   # Razor views (Bootstrap)
    wwwroot/                 # css/js/bootstrap locais (sem CDN)
```

## Pré-requisitos

- .NET SDK 8.0
- Docker Desktop (para o SQL Server)
- Uma API key do [Google AI Studio](https://aistudio.google.com/apikey) para as features de IA (opcional — sem ela, diagnóstico/plano falham com uma mensagem amigável, o resto do app funciona normalmente)

## Configuração

1. **Banco de dados**: edite a senha em `docker-compose.yml` (`MSSQL_SA_PASSWORD`) e use a
   **mesma senha** na connection string de `src/TrilhaMvc/appsettings.Development.json`
   (`ConnectionStrings:DefaultConnection`). A senha precisa ter 8+ caracteres com maiúscula,
   minúscula, número e símbolo (requisito do SQL Server).

2. **Gemini**: coloque sua API key em `Gemini:ApiKey` (mesmo arquivo). O modelo padrão é
   `gemini-2.5-flash`, configurável em `Gemini:Model`.

3. **Admins**: adicione os emails que devem ter acesso ao painel `/Admin` em `Admin:Emails`.
   Não existe uma "senha de admin" separada — é só uma role atribuída automaticamente, no
   startup da aplicação, a qualquer usuário já cadastrado cujo email esteja nessa lista.

4. **Login com Google (opcional)**: preencha `Authentication:Google:ClientId` e `ClientSecret`
   para habilitar o botão "Continuar com Google" na tela de login. Deixe em branco para
   ocultá-lo.

`appsettings.Development.json` não deve ser commitado com segredos reais em um repositório
compartilhado — trate-o como local.

## Rodando

```bash
# 1. Sobe o SQL Server
docker compose up -d

# 2. Aplica as migrations (cria o banco "Trilha" e as tabelas)
cd src/TrilhaMvc
dotnet ef database update

# 3. Roda o app (o seed do currículo e das roles de admin acontece automaticamente no startup)
dotnet run
```

Acesse `https://localhost:5001` (ou a porta impressa no console). Crie uma conta em `/Account`,
complete o onboarding e explore o dashboard. Para acessar `/Admin`, cadastre-se com um email que
esteja em `Admin:Emails` e reinicie o app (o seed roda no startup).

## Notas de arquitetura

- **RLS do Supabase → autorização em código**: as regras de acesso que existiam como Row Level
  Security no Postgres (ex.: "só vejo minhas próprias respostas", "aulas só aparecem se
  publicadas") foram reimplementadas explicitamente nos `Services` (filtro por `UserId`,
  checagem de `Publicada`), já que EF Core + SQL Server não têm RLS nativo por padrão.
- **IA**: `GeminiService`/`DiagnosticoService`/`PlanoService` chamam a Generative Language API
  do Google diretamente via `HttpClient`, reaproveitando os mesmos prompts em português do app
  original.
- **Interatividade**: a maior parte das telas usa postback tradicional de formulário (MVC
  puro). A única exceção é a resposta de exercícios na aula, que usa uma chamada `fetch` simples
  para preservar o feedback imediato (correto/errado) sem recarregar a página — o restante da
  tela é renderizado no servidor.
