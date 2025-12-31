# EduFlow - Educational Institution Management System

A comprehensive student management system built for educational institutions. The application provides a modern Arabic-language interface (RTL) for managing students, teachers, classes, subjects, attendance tracking, and fee collection.

## Features

### Student Management
- Complete student profiles with personal information
- Multiple phone numbers and family members per student
- Student photo upload and QR code generation
- Status history tracking (active, inactive, suspended, graduated)
- Class assignment with historical tracking
- Subject-level assignments for individualized learning

### Teacher Management
- Teacher profiles with qualifications and experience
- Salary management
- Multiple phone numbers per teacher
- Subject and level assignments
- Teaching schedule tracking

### Academic Management
- Class creation and management with capacity limits
- Subject management with multiple levels (basic, intermediate, advanced)
- Student-level tracking for each subject
- Class-subject-teacher assignments
- Dynamic curriculum management

### Attendance System
- Daily attendance tracking
- Multiple status types (present, absent, late, excused)
- Class-based and student-based attendance views
- Historical attendance records

### Fee Management
- Global monthly fee settings with effective dates
- Per-student discount management
- Historical tracking of fee and discount changes
- Automated fee calculations

### Search and Reporting
- Advanced student search functionality
- Dashboard with key metrics and charts
- Student, teacher, and class statistics
- Attendance reports

## Technology Stack

### Frontend
- **Framework**: React 19 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI
- **Styling**: Tailwind CSS v4 with CSS variables
- **Charts**: Recharts for data visualization
- **Internationalization**: Custom i18n context with Arabic (RTL) support

### Backend
- **Runtime**: Node.js with Express
- **Language**: TypeScript (ESM modules)
- **API Style**: RESTful JSON API
- **Build Tool**: esbuild for production, tsx for development

### Database
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-kit for migrations
- **Schema**: Shared between frontend and backend
- **Validation**: Zod schemas generated from Drizzle

## Architecture

The application follows a modern full-stack architecture:

```
/data/repos/Ggg
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/    # UI components
│   │   ├── pages/         # Page components
│   │   ├── lib/           # Utilities and helpers
│   │   └── hooks/         # Custom React hooks
│   ├── index.html
│   └── public/
├── server/                # Express backend
│   ├── index.ts          # Server entry point
│   ├── routes.ts         # API route definitions
│   ├── db.ts             # Database connection
│   ├── storage.ts        # Data access layer
│   ├── vite.ts           # Vite dev server integration
│   └── static.ts         # Static file serving
├── shared/               # Shared code
│   └── schema.ts         # Database schema and types
├── migrations/           # Database migrations
├── script/              # Build scripts
├── attached_assets/     # Static assets
└── package.json
```

## Database Schema

The system uses a comprehensive PostgreSQL schema with the following main tables:

- `users` - Authentication
- `students` - Student basic information
- `phone_numbers` - Student phone numbers
- `family_members` - Student family contacts
- `teachers` - Teacher information
- `teacher_phones` - Teacher contact numbers
- `classes` - Class definitions
- `subjects` - Subject catalog
- `levels` - Level definitions (basic, intermediate, advanced)
- `student_classes` - Student-class assignments with history
- `students_level` - Student subject levels with history
- `subject_levels` - Subject-level relationships
- `teacher_levels` - Teacher subject-level qualifications
- `class_subjects` - Class curriculum with teacher assignments
- `attendance` - Attendance records
- `monthly_fees` - Global fee settings with history
- `student_discounts` - Per-student discounts with history
- `student_status_history` - Student status tracking

## Getting Started

### Prerequisites

- Node.js 20+ 
- PostgreSQL 14+
- npm or pnpm

### Installation

1. Clone the repository:
```bash
git clone https://github.com/star700400/Ggg.git
cd Ggg
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` and configure:
- `DATABASE_URL` - PostgreSQL connection string
- `PORT` - Server port (default: 3000)
- `NODE_ENV` - Environment (development/production)

4. Run database migrations:
```bash
npm run db:push
```

5. Start the development server:
```bash
# Start both client and server
npm run dev

# Or start them separately:
npm run dev:client  # Frontend on port 5000
npm run dev         # Backend on port 3000
```

### Building for Production

```bash
npm run build
npm start
```

## Development

### Project Structure

- **Shared Types**: Database schemas and types are defined in `/shared/schema.ts` and imported by both client and server
- **Path Aliases**: 
  - `@/` for client source files
  - `@shared/` for shared code
  - `@assets/` for attached assets
- **API Routes**: All API endpoints are prefixed with `/api`
- **Storage Layer**: Abstract `IStorage` interface allows for different implementations

### Key Scripts

```bash
npm run dev          # Start backend development server
npm run dev:client   # Start frontend development server  
npm run build        # Build for production
npm run start        # Start production server
npm run check        # TypeScript type checking
npm run db:push      # Push schema changes to database
```

### API Endpoints

#### Students
- `GET /api/students` - Get all students with class info
- `GET /api/students/:id` - Get single student
- `POST /api/students` - Create student
- `PUT /api/students/:id` - Update student
- `DELETE /api/students/:id` - Delete student
- `GET /api/students/:id/status` - Get current status
- `POST /api/students/:id/status` - Update status
- `GET /api/students/:id/phone-numbers` - Get phone numbers
- `POST /api/students/:id/phone-numbers` - Add phone number
- `GET /api/students/:id/family-members` - Get family members
- `POST /api/students/:id/family-members` - Add family member

#### Teachers
- `GET /api/teachers` - Get all teachers
- `GET /api/teachers/:id` - Get single teacher
- `POST /api/teachers` - Create teacher
- `PUT /api/teachers/:id` - Update teacher
- `DELETE /api/teachers/:id` - Delete teacher
- `GET /api/teachers/:id/phones` - Get teacher phones
- `POST /api/teachers/:id/phones` - Add phone number
- `GET /api/teachers/:id/levels` - Get teacher subject/levels

#### Classes
- `GET /api/classes` - Get all classes
- `GET /api/classes/:id` - Get single class
- `POST /api/classes` - Create class
- `PUT /api/classes/:id` - Update class
- `DELETE /api/classes/:id` - Delete class
- `GET /api/classes/:id/students` - Get students in class
- `GET /api/classes/:id/subjects` - Get class subjects
- `POST /api/classes/:id/subjects` - Add subject to class

#### Subjects & Levels
- `GET /api/subjects` - Get all subjects
- `GET /api/subjects/:id` - Get single subject
- `POST /api/subjects` - Create subject
- `GET /api/levels` - Get all levels
- `POST /api/levels` - Create level
- `GET /api/subjects-with-levels` - Get subjects with their levels

#### Attendance
- `POST /api/attendance` - Record attendance
- `GET /api/attendance/student/:studentId/date/:date` - Get attendance by student and date
- `GET /api/attendance/class/:classId/date/:date` - Get class attendance
- `GET /api/attendance/student/:studentId/history` - Get attendance history

#### Fees
- `GET /api/settings/monthly-fee/current` - Get current fee
- `POST /api/settings/monthly-fee` - Set new monthly fee
- `GET /api/students/:id/discount/current` - Get student discount
- `POST /api/students/:id/discount` - Set student discount

## Features in Detail

### Temporal Data Management

The system uses a temporal data model for tracking changes over time:

- **Effective Dates**: Most assignments (class, level, fee, discount) have an `effectiveDate` field
- **Historical Tracking**: Previous assignments are preserved for historical reporting
- **Point-in-Time Queries**: Query data "as of" any past date
- **Audit Trail**: Complete history of all changes with timestamps

### Arabic RTL Support

The entire interface is designed for Arabic language with RTL layout:

- All text content is in Arabic
- Layout automatically adapts to RTL
- Date and number formatting follows Arabic conventions
- Custom i18n context for translation management

### Responsive Design

- Mobile-first approach
- Adaptive layouts for different screen sizes
- Touch-friendly UI components
- Progressive enhancement

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run type checking: `npm run check`
5. Commit your changes
6. Push to the branch
7. Create a Pull Request

## License

MIT

## Support

For questions and support, please open an issue on GitHub.

## Acknowledgments

- Built with [Drizzle ORM](https://orm.drizzle.team/)
- UI components from [shadcn/ui](https://ui.shadcn.com/)
- Icons from [Lucide](https://lucide.dev/)
- Charts from [Recharts](https://recharts.org/)
