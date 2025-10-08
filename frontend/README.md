This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.



#### timesheet #############
## 📊 Sistema de Timesheet

Sistema de registro de ponto com arquitetura frontend inteligente que combina dados da API com cache local. Implementa navegação semanal através de offset de datas calculado no cliente, mantendo persistência via `savedDataCache` para dados de semanas não-atuais. O fluxo utiliza `Promise.all` para carregamento paralelo de projetos e timesheet, com sincronização automática entre estado React e DOM após operações de CRUD. Validações de formato de tempo multi-input (H:MM, Xh, XhYmin) com parsing customizado e atualização reativa dos totais via useEffect.

## 🔄 Sistema de Controle de Estado de Timesheet

Implementação de máquina de estados para timesheet com persistência em PostgreSQL usando campo JSONB week_status. Backend NestJS utiliza query parameters para navegação temporal via offset de semanas, eliminando cache client-side em favor de source of truth centralizado. Sistema de permissões baseado em roles (user/admin) controla transições de estado (draft → submitted → locked) através de endpoint RESTful dedicado. Frontend React implementa validação reativa baseada em status da semana, desabilitando edição conforme regras de negócio e estado atual do workflow de aprovação.
{
  "email": "user@luksoft.com",
  "name": "João Silva", 
  "password": "123456"
}
{
Email: admin@luksoft.com
Senha: 123456
}
PARA INICIAR O CONTAINER NO DOCKER (ao fazer isso não precisa abrir a pasta backendp)

no terminal do pc Node.js command prompt
# Para parar
docker stop luksoft_backend luksoft_postgres

# Para iniciar
docker start luksoft_postgres
docker start luksoft_backend

# Verifique se os containers estão rodando:
docker ps

##########################################################
# Sistema de Perfil de Usuário - Luksoft

## Tecnologias Utilizadas

### Backend (NestJS)
- **Framework**: NestJS com TypeScript
- **Banco de Dados**: PostgreSQL com TypeORM
- **Autenticação**: JWT com Guards
- **Upload de Arquivos**: Multer
- **Validação**: class-validator

### Frontend (Next.js)
- **Framework**: Next.js 14 com TypeScript
- **Estilização**: CSS Modules
- **Ícones**: Lucide React
- **Cliente HTTP**: Axios

## Estrutura do Backend

### Entidade User
Localização: `src/users/entities/user.entity.ts`

Campos principais:
- **Básicos**: `id`, `email`, `name`, `password`, `role`, `avatar`
- **Pessoais**: `birthDate`, `cpf`
- **Contato**: `phone`, `whatsapp`
- **Endereço**: `street`, `city`, `state`, `zipCode`
- **Profissionais**: `department`, `position`

### Endpoints da API

#### Perfil
- `GET /users/profile` - Perfil do usuário atual
- `GET /users/profile/:id` - Perfil por ID (próprio usuário ou admin)
- `PUT /users/profile/:id` - Atualizar perfil (próprio usuário ou admin)
- `POST /users/upload-avatar` - Upload de avatar

#### Validações (UpdateProfileDto)
- **CPF**: Exatamente 11 dígitos numéricos
- **Telefone/WhatsApp**: Formato `(xx) xxxxx-xxxx`
- **Estado**: 2 caracteres (ex: SP)
- **CEP**: Formato `xxxxx-xxx`
- **Data**: ISO 8601 date string

### Permissões
- Usuários podem ver/editar apenas seu próprio perfil
- Administradores podem ver/editar qualquer perfil
- Validação via JWT + role checking

## Estrutura do Frontend

### Página de Perfil
Localização: `src/app/profile/page.tsx`

### Funcionalidades
- **Visualização**: Todos os campos do perfil
- **Edição**: Formulário com validação em tempo real
- **Upload de Avatar**: Drag & drop ou clique
- **Formatação Automática**: CPF, telefone, CEP
- **Navegação**: Enter para próximo campo
- **Validação**: Apenas campos preenchidos são enviados

### Serviços API
Localização: `src/lib/api.ts`

Métodos principais:
```typescript
userService.getFullProfile(userId)    // Buscar perfil
userService.updateFullProfile(id, data) // Atualizar perfil
userService.uploadAvatar(formData)    // Upload avatar
formatUtils.formatCPF(cpf)           // Formatação
```

## Comandos Docker

### Iniciar Sistema
```bash
# Iniciar containers
docker start luksoft_postgres
docker start luksoft_backend

# Verificar status
docker ps

# Parar containers
docker stop luksoft_backend luksoft_postgres
```

### Desenvolvimento
```bash
# Rebuildar containers
docker-compose up --build

# Logs do backend
docker-compose logs backend

# Acessar banco
docker exec -it luksoft_postgres psql -U postgres -d luksoft
```

## Estrutura de Arquivos Críticos

### Backend
```
src/users/
├── entities/user.entity.ts         # Definição da tabela
├── users.service.ts                # Lógica de negócio
├── users.controller.ts             # Endpoints da API
├── update-profile.dto.ts           # Validação de entrada
└── upload-avatar.dto.ts            # Validação de upload
```

### Frontend
```
src/app/profile/
├── page.tsx                        # Página principal
└── profile.module.css              # Estilos

src/lib/
└── api.ts                          # Serviços e formatação
```

## Principais Padrões de Código

### Validação de Dados
- Backend: DTOs com class-validator
- Frontend: Limpeza de campos vazios antes do envio
- Formatação em tempo real nos inputs

### Autenticação
- JWT Bearer token em todas as requisições
- Validação de permissões no backend
- Redirecionamento automático se não autenticado

### Upload de Arquivos
- Validação: JPG, JPEG, PNG (máx 2MB)
- Renomeação: email sanitizado como nome
- Pasta: `./uploads/avatars/`

### AuthContext, tem:

✅ Gerenciamento global do usuário
✅ Função updateUser para atualizar dados
✅ Sincronização com localStorage

## Debugging e Testes

### Thunder Client (VS Code)
1. **Login**: `POST /auth/login` para obter token
2. **Headers**: `Authorization: Bearer {token}`
3. **Teste GET**: `/users/profile/:id`
4. **Teste PUT**: `/users/profile/:id` com JSON

### Console do Navegador
```javascript
// Verificar dados do usuário
console.log(JSON.parse(localStorage.getItem('user')))

// Verificar token
console.log(localStorage.getItem('token'))
```

### Logs do Backend
- Arquivo: Container logs via `docker-compose logs`
- Endpoint hits e erros de validação
- SQL queries (se habilitado no TypeORM)

## Expansões Futuras

### Campos Adicionais
Para adicionar novos campos:
1. Atualizar `user.entity.ts` (nullable: true)
2. Adicionar no `UpdateProfileDto`
3. Incluir no frontend (formulário + validação)
4. Reiniciar containers para migração automática

### Validações Personalizadas
- CPF: Implementar validação real de CPF
- CEP: Integração com API dos Correios
- Telefone: Validação por operadora

### Segurança
- Rate limiting nos endpoints
- Sanitização adicional de uploads
- Logs de auditoria para mudanças de perfil
## Atualizações - 07/10/2025

### Backend
- Adicionado campo `submittedAt` na interface `TimesheetListItem` e entidade `User.weekComments`
- Implementado salvamento automático da data de submissão ao enviar timesheet (`updateWeekStatus`)
- Corrigido retorno de `adminComment` no método `getWeekTimesheetWithOffset` (adicionado `weekComments` ao select)
- Ajustado `adminTimesheetAction` para preservar dados existentes ao salvar comentários (spread operator)
- Configurado timezone `America/Sao_Paulo` nos containers Docker (postgres e backend)

### Frontend - Admin
- Modificado filtro da lista principal (`/admin/timesheets`) para exibir apenas usuários com semanas `submitted`
- Substituído filtro por ID por filtros de nome e email (busca case-insensitive)
- Implementado filtro por período de datas (de/até) que retorna todos os status
- Ajustado coluna "Último Envio" para exibir `submittedAt` real ao invés de `weekStart`
- Adicionado filtro múltiplo (checkboxes) de status na página de detalhes (`/admin/timesheets/[userId]`)
- Por padrão, página de detalhes exibe apenas semanas `submitted`

### Frontend - Usuário
- Corrigido exibição de `adminComment` no timesheet (adicionado campo na interface `WeekTimesheetData`)
- Implementado visualização de feedback do administrador para semanas devolvidas/rejeitadas