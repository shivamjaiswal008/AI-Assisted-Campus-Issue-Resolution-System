# AI-Assisted Campus Issue Resolution & Operational Intelligence System

A role-based campus issue management system for reporting, reviewing, assigning, tracking, and resolving campus problems.

## Technology Stack
- Frontend: React, TypeScript, Vite
- Backend: Python, FastAPI
- Database: PostgreSQL, SQLAlchemy
- AI: Built-in classification and similarity suggestions; optional Gemini integration

## Main Features
- Student registration and login.
- AI-assisted complaint category and priority suggestions.
- Similar open complaint detection.
- Admin review and department/staff assignment.
- Staff task management and complaint status updates.
- Staff account deactivation and reactivation.
- Role-based API access and JWT authentication.
- Notifications, complaint history, and dashboard analytics.
- Responsive interface.

## Complaint Workflow
1. Student reports a campus issue.
2. System provides AI suggestions.
3. Admin reviews and assigns the complaint to an active staff member.
4. Staff works on the complaint and updates its status.
5. Student confirms resolution and closes the complaint.
6. Complaint history records the workflow.

## Project Structure
- `backend/` - FastAPI application, database models, API routes, seed script, and tests.
- `frontend/` - React and TypeScript application.
- `docs/screenshots/` - Project screenshots.
- `SETUP_GUIDE.md` - Windows setup and demo guide in Hindi/Hinglish.

## Getting Started
Follow [SETUP_GUIDE.md](SETUP_GUIDE.md) for setup instructions, database configuration, and demo accounts.

Backend API documentation: http://localhost:8000/docs
Frontend: http://localhost:5173

## Testing
Backend tests: `cd backend` then `python -m pytest`.
Frontend production build: `npm --prefix .\frontend run build`.

## Security Notes
- Passwords are hashed.
- JWT authentication protects API access.
- API routes enforce role-based permissions.
- Public registration creates student accounts only.
- Configure a strong private SECRET_KEY before deployment.
- Never commit `.env` files or API keys.

## Team
- Shivansh Dubey
- Shivam Jaiswal
- Satyam Singh

Supervisor: Ms. Neha Kulshrestha
Institution: BBDITM, Lucknow
