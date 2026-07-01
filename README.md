# 🚀 Porter OS - Consulting Hub Platform

A cutting-edge AI-powered consulting hub built with **Next.js** and **TypeScript**, designed to streamline client management, financial analysis, and strategic planning for consulting teams.

## 📋 Overview

**Porter OS** is a comprehensive platform that combines powerful AI tools with intuitive client management capabilities. It empowers consulting professionals with advanced analytics, document management, and automated insights to deliver exceptional client value.

### Key Highlights
- 🤖 **AI-Powered Tools**: Leverage Claude & Google Generative AI for market analysis and action planning
- 💼 **Client Management**: Comprehensive client database with sector categorization and engagement tracking
- 📊 **Financial Tools**: OFX conversion, reconciliation checking, cohort analysis, and fuzzy clustering
- 🎙️ **Meeting Transcription**: Fireflies.ai integration for automatic meeting transcription and summarization
- 📚 **Knowledge Management**: Organize and share models, processes, and documents with your team
- 🎨 **Beautiful UI**: Modern, customizable interface with dark/light theme support using Tailwind CSS
- 👥 **Admin Panel**: User management, client administration, and content curation
- 📅 **Event Calendar**: Schedule and track important events and meetings
- ❤️ **Favorites System**: Quick-access to frequently used tools and content

---

## 🛠️ Tech Stack

### Frontend
- **Framework**: Next.js 16.1.6 with App Router
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4 + PostCSS
- **UI Components**: Radix UI (30+ components)
- **Icons**: Lucide React
- **Forms**: React Hook Form + Zod validation

### Backend & APIs
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth with SSR
- **AI Models**: 
  - Claude Haiku/Opus (Anthropic)
  - Google Generative AI
  - Google GenAI (alternative)
- **External APIs**: Fireflies.ai for transcription

### Data & Processing
- **PDF**: React-PDF, jsPDF, html2canvas-pro
- **Spreadsheets**: XLSX (Excel), JSZip for compression
- **Document Parsing**: Mammoth (Word docs)
- **Search**: Fuzzball for fuzzy string matching
- **Charts**: Recharts
- **Date Handling**: date-fns

### Additional Libraries
- **React Markdown**: For content rendering
- **Markdown GFM**: GitHub-flavored markdown support
- **Sonner**: Toast notifications
- **Vaul**: UI drawers
- **Embla**: Carousel component
- **Vercel Analytics**: Analytics tracking

---

## 📁 Project Structure

```
porter_os/
├── app/                          # Next.js App Router
│   ├── (dashboard)/              # Main application layout
│   │   ├── page.tsx              # Dashboard home
│   │   ├── admin/                # Admin panel (users, content, clients)
│   │   ├── clientes/             # Client management
│   │   ├── conhecimento/         # Knowledge base (People & Management)
│   │   ├── ferramentas/          # Tools section
│   │   │   ├── analise-mercado/  # Market analysis tool
│   │   │   ├── plano-acao/       # Action planning tool
│   │   │   ├── estrategia/       # Strategy tools
│   │   │   └── financas/         # Financial tools
│   │   ├── modelos/              # Models & templates
│   │   └── processos/            # Processes documentation
│   ├── api/                      # Backend API routes
│   │   ├── admin/                # User/admin management
│   │   ├── clientes/             # Client CRUD
│   │   ├── documents/            # Document management
│   │   ├── favorites/            # Favorites management
│   │   ├── profile/              # User profile
│   │   ├── fireflies/            # Fireflies transcription
│   │   ├── calendar-events/      # Event management
│   │   ├── news/                 # News/announcements
│   │   ├── plano-acao/           # Action plan generation
│   │   ├── analise-mercado/      # Market analysis generation
│   │   ├── tool-settings/        # Tool configuration
│   │   └── setup-admin/          # First-time setup
│   ├── auth/                     # Authentication pages
│   │   ├── login/
│   │   ├── set-password/
│   │   ├── reset-password/
│   │   └── accept-invite/
│   └── perfil/                   # User profile page
├── components/
│   ├── layout/                   # Header, Sidebar, Navigation
│   ├── admin/                    # Admin components
│   ├── calendar/                 # Calendar components
│   ├── client/                   # Client-related components
│   ├── favorites/                # Favorites system
│   ├── news/                     # News section
│   ├── ui/                       # Radix UI wrapper components
│   ├── icons/                    # Theme-aware icon wrapper
│   ├── MarkdownRenderer.tsx      # Markdown rendering
│   └── ThemeToggle.tsx           # Dark/light mode
├── lib/
│   ├── content-registry.ts       # Tools, processes, templates registry
│   ├── fireflies.ts              # Fireflies API client
│   ├── markdown-to-pdf.tsx       # Markdown to PDF conversion
│   ├── pdf-utils.ts              # PDF utilities
│   ├── utils.ts                  # General utilities
│   ├── supabase/                 # Supabase client setup
│   ├── server/                   # Server utilities
│   └── finance/                  # Finance calculation utilities
├── hooks/
│   ├── use-mobile.ts             # Mobile detection
│   ├── use-toast.ts              # Toast notifications
│   └── useFavorites.ts           # Favorites management
├── types/
│   └── index.ts                  # TypeScript type definitions
├── supabase/
│   └── migrations/               # Database migrations
├── public/                       # Static assets
├── middleware.ts                 # Next.js middleware (auth)
├── tailwind.config.ts            # Tailwind configuration
├── next.config.mjs               # Next.js configuration
├── tsconfig.json                 # TypeScript configuration
└── package.json                  # Dependencies & scripts
```

---

## 🎯 Core Features

### 1. **Dashboard** (`/`)
Your central hub featuring:
- Favorites quick access
- Event calendar
- Latest news/announcements

### 2. **Ferramentas (Tools)** - AI-Powered Analytics

#### 📊 Estratégia (Strategy)
- **Análise de Mercado**: Generate comprehensive market analysis using AI based on company data
- **Plano de Ação**: Create detailed action plans to solve client problems

#### 💰 Finanças (Finance)
- **Conversor OFX → XLSX**: Transform bank statements (OFX) into editable Excel spreadsheets
- **Conferir Conciliação**: Compare OFX bank statements with ERP data for reconciliation verification
- **Fuzzy Clustering**: Group similar texts using fuzzy matching to standardize descriptions
- **Análise de Cohort**: Analyze customer retention and recurring revenue with cohort analysis
- **Fireflies Transcripts**: Process and analyze meeting transcriptions from Fireflies.ai

### 3. **Clientes (Client Management)** (`/clientes`)
- Browse all clients with sector categorization (Technology, Healthcare, Financial, Retail, etc.)
- Search clients by name or sector
- View client contact information
- Detailed client dossiers with associated documents

### 4. **Modelos (Models & Templates)** (`/modelos`)
- Access pre-built strategic and financial models
- Download templates as files or access via links
- Organized by category with rich metadata

### 5. **Processos (Processes)** (`/processos`)
- Reference materials for consulting processes
- Process documentation and best practices

### 6. **Gente & Gestão (People & Management)** (`/conhecimento`)
- Knowledge base for team management topics
- Organizational insights and resources

### 7. **Admin Panel** (`/admin`)
*Admin users only*
- **Usuários**: Manage team members and roles
- **Novidades**: Create and manage announcements
- **Clientes**: Add, edit, and manage client database
- **Modelos**: Upload and manage model templates
- **Ferramentas**: Configure tool settings
- **Processos**: Manage process documentation
- **Gente & Gestão**: Manage knowledge base content

### 8. **User Profile** (`/perfil`)
- Complete profile information (name, email, phone, birthday, city, department)
- Avatar/profile picture
- Profile completion prompts for new users

### 9. **Authentication**
- Email/password login with Supabase Auth
- Password reset functionality
- Invite links for team members
- Admin setup for first-time deployment

---

## 🔐 Authentication & Authorization

### User Roles
- **Regular User**: Access to tools, clients, and knowledge base
- **Admin**: Full access including user management and content curation

### Auth Flow
1. Login via Supabase Auth (`/auth/login`)
2. Session managed via SSR with secure cookies
3. Middleware protects routes - unauthorized users redirected to login
4. Public paths: authentication pages only
5. Protected paths: require authenticated session

### Features
- Secure password reset
- User invitation system with custom links
- Profile completion workflow
- Admin-only setup route (`/api/setup-admin`)

---

## 🗄️ Database Schema (Supabase)

Key tables managed through Supabase:
- **profiles**: User profile information
- **clients**: Client company data with sectors and engagement info
- **documents**: Models and templates (file or link based)
- **calendar_events**: Meeting and event scheduling
- **news**: Announcements and updates
- **favorites**: User's favorite tools and content
- **tool_settings**: Configuration for individual tools

---

## 🎨 Customization & Theming

### Theme System
- **Light/Dark Mode**: Toggle in header
- **CSS Variables**: Customize colors in `app/globals.css`
- **TweakCN Integration**: Reference `EXAMPLE_THEME_SETUP.md` for color customization
- **Tailwind CSS v4**: Modern utility-first approach with `@theme` directive

### Available Color Palettes
- Primary, Secondary, Accent colors
- Destructive (error) color
- Card, Sidebar, and UI element colors
- Full support for light/dark variants

---

## 📦 Installation & Setup

### Prerequisites
- Node.js 18+
- pnpm (recommended) or npm
- Supabase account
- Environment variables configured

### Environment Variables

Create a `.env.local` file:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key

# AI APIs
ANTHROPIC_API_KEY=your_anthropic_key
GOOGLE_API_KEY=your_google_api_key

# Fireflies.ai
FIREFLIES_API_KEY=your_fireflies_key

# Optional: Vercel Analytics
NEXT_PUBLIC_VERCEL_ANALYTICS_ID=your_analytics_id
```

### Installation Steps

```bash
# Clone the repository
git clone <repository-url>
cd porter_os

# Install dependencies with pnpm
pnpm install

# Or with npm
npm install

# Run development server
pnpm dev

# Open in browser
# Navigate to http://localhost:3000
```

---

## 🚀 Deployment

### Build for Production

```bash
# Build the project
pnpm build

# Start production server
pnpm start
```

### Deployment Platforms
- **Vercel**: Recommended (Next.js creator)
- **Netlify**: Supported
- **Docker**: Can containerize with provided dependencies
- **Traditional Servers**: Run `pnpm build && pnpm start`

### Build Notes
- TypeScript build errors are ignored (configurable)
- Images are unoptimized for better compatibility
- All dependencies are locked via pnpm-lock.yaml

---

## 🔄 Git History & Development

Recent commits show active development:
- Fireflies integration with fuzzy client matching
- OFX transaction date filtering
- Client management enhancements
- Tool configuration system
- User authentication flow improvements
- Email invitation system

---

## 📚 Key Technologies Explained

### Supabase Integration
- Real-time database with PostgreSQL
- Built-in authentication with multiple providers
- Row-level security for data protection
- Automatic CRUD API generation

### Radix UI Components
Headless UI components providing:
- Accessible accordion, dialog, dropdown, popover systems
- Form inputs (text, checkbox, radio, select, OTP)
- Navigation and layout components
- Modal and sheet dialogs
- Toast notifications

### AI Integration
- **Anthropic Claude**: For strategic analysis and planning
- **Google Generative AI**: Alternative AI model support
- **Streaming responses**: Real-time AI output
- **Error handling**: Retry logic and graceful degradation

### PDF & Document Processing
- Convert Markdown to PDF
- Export analysis results as downloadable files
- Parse Word documents (.docx)
- Process Excel files (.xlsx)

---

## 🎓 Learning Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Supabase Docs](https://supabase.io/docs)
- [Tailwind CSS](https://tailwindcss.com)
- [Radix UI](https://www.radix-ui.com)
- [TypeScript Handbook](https://www.typescriptlang.org/docs)
- [React Documentation](https://react.dev)

---

## 🐛 Troubleshooting

### Common Issues

**Build Errors with TypeScript**
- Check `tsconfig.json` - TypeScript strict mode is enabled
- Some errors are intentionally ignored in `next.config.mjs`

**Environment Variables Not Loading**
- Ensure `.env.local` is in the root directory
- Variables must start with `NEXT_PUBLIC_` to be available in browser
- Restart dev server after changing `.env.local`

**Supabase Connection Issues**
- Verify `NEXT_PUBLIC_SUPABASE_URL` and key are correct
- Check network tab in DevTools for API errors
- Ensure SSL certificates are valid

**AI API Errors**
- Verify API keys are valid and have remaining credits
- Check rate limits and quota
- Retry logic activates automatically for transient errors

---

## 📝 Contributing

When adding new features:

1. **New Tools**: Add to `lib/content-registry.ts`
2. **API Routes**: Create in `app/api/[feature]/route.ts`
3. **Components**: Use existing Radix UI wrappers in `components/ui/`
4. **Types**: Add to `types/index.ts`
5. **Database**: Create Supabase migrations in `supabase/migrations/`

---

## 📞 Support

For issues, feature requests, or questions:
- Check existing documentation in `EXAMPLE_THEME_SETUP.md`
- Review recent git commits for context
- Consult AI tool documentation for specific features
- Refer to component stories for UI patterns

---

## 📄 License

This project is built with modern open-source technologies and follows their respective licenses.

---

## 🎉 Project Highlights

✨ **What Makes Porter OS Special:**
- **Comprehensive**: Combines client management, AI tools, and knowledge sharing
- **Enterprise-Ready**: Admin panel, user management, role-based access
- **Developer-Friendly**: Modern stack with TypeScript, excellent tooling
- **Beautiful**: Polished UI with theme customization and responsiveness
- **Scalable**: Built on Supabase for real-time, scalable backend
- **AI-Powered**: Integrated with Claude and Google AI for intelligent analysis
- **Production-Ready**: Deployed to Vercel with analytics tracking

---

**Built with ❤️ using Next.js, TypeScript, Tailwind CSS, and cutting-edge AI technologies.**

*Last Updated: March 16, 2026*
