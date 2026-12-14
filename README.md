# AI-Assisted Campus Issue Resolution & Operational Intelligence System

A role-based campus issue management platform that helps students report problems, administrators review and assign complaints, and staff members track and resolve assigned tasks. The system combines workflow automation, AI-assisted recommendations, complaint similarity detection, notifications, and operational analytics.

## Table of Contents

- [Overview](#overview)
- [Problem Statement](#problem-statement)
- [Project Objectives](#project-objectives)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Complaint Resolution Workflow](#complaint-resolution-workflow)
- [AI and Intelligence Features](#ai-and-intelligence-features)
- [User Roles](#user-roles)
- [Screenshots](#screenshots)
- [Project Structure](#project-structure)
- [Installation and Setup](#installation-and-setup)
- [Demo Accounts](#demo-accounts)
- [API Documentation](#api-documentation)
- [Database Design](#database-design)
- [Security](#security)
- [Testing](#testing)
- [Current Limitations and Future Scope](#current-limitations-and-future-scope)
- [Team](#team)

## Overview

Campus environments regularly face problems such as electrical faults, plumbing issues, housekeeping requirements, damaged furniture, and IT-related complaints. When these issues are reported through informal channels, tracking ownership, monitoring progress, and ensuring timely resolution can become difficult.

This project provides a centralized digital platform for managing the complete campus complaint lifecycle.

Students can submit complaints and track their progress. Administrators can review complaints, prioritize them, and assign them to appropriate departments or staff members. Staff members can manage assigned tasks and update their resolution status.

The system also provides AI-assisted category and priority suggestions, similar complaint detection, notifications, complaint history, and dashboard analytics to support better operational decisions.

## Problem Statement

Traditional campus complaint handling may involve manual communication, scattered records, unclear responsibility, and limited visibility into resolution progress.

The proposed system addresses these challenges through:

- Centralized complaint registration and tracking.
- Structured assignment of complaints to responsible staff.
- Transparent status updates and complaint history.
- AI-assisted recommendations for complaint handling.
- Identification of repeated or similar campus issues.
- Dashboard-based operational monitoring.

## Project Objectives

1. Provide a single platform for campus issue reporting and management.
2. Establish clear responsibilities for students, administrators, and staff.
3. Reduce manual effort in complaint categorization and assignment.
4. Identify similar open complaints to highlight recurring problems.
5. Maintain a history of complaint status changes.
6. Monitor operational performance through dashboard analytics.
7. Implement secure authentication and role-based authorization.

## Key Features

### Student Features

- Student registration and secure login.
- Submit new campus complaints with issue details and location.
- Receive AI-assisted category and priority suggestions.
- View similar open complaints.
- Track complaint status and assigned progress.
- Receive notifications and view complaint history.
- Confirm resolution and close completed complaints.

### Administrator Features

- Review and manage submitted complaints.
- Examine AI suggestions and similar complaints.
- Assign complaints to suitable departments and active staff members.
- Manage staff accounts, including deactivation and reactivation.
- Monitor complaint activity and status changes.
- Access dashboard analytics and notifications.

### Staff Features

- Access assigned complaint tasks.
- View relevant complaint details.
- Start working on assigned tasks.
- Add progress or resolution notes.
- Update complaint status and mark work as resolved.

### Operational Intelligence

- AI-assisted complaint categorization.
- Rule-based priority recommendations.
- Similar open complaint detection.
- Complaint history and status tracking.
- Dashboard analytics for operational monitoring.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Authentication | JWT-based authentication |
| Password Security | Scrypt password hashing |
| AI / Text Processing | Naive Bayes, TF-IDF, cosine similarity, rule-based logic |
| Optional AI Integration | Google Gemini API |
| Testing | Pytest |
| API Documentation | OpenAPI / Swagger UI |

## System Architecture

The application follows a frontend-backend-database architecture.

```text
+-------------------------------+
|          User Interface       |
|       React + TypeScript      |
|                               |
|  Student | Admin | Staff      |
+---------------+---------------+
                |
                | HTTP / REST API
                v
+-------------------------------+
|         FastAPI Backend       |
|                               |
| Authentication and RBAC       |
| Complaint Management          |
| Staff and Admin Management    |
| AI-assisted Recommendations   |
| Notifications and Analytics   |
+---------------+---------------+
                |
                v
+-------------------------------+
|       PostgreSQL Database     |
|                               |
| Users and Departments         |
| Complaints                    |
| Status History                |
| Notifications                 |
+-------------------------------+
```

The frontend communicates with the FastAPI backend through API requests. The backend handles authentication, authorization, business logic, AI-assisted processing, and database operations.

## Complaint Resolution Workflow

```text
Student Reports a Campus Issue
              |
              v
AI-assisted Category and Priority Suggestions
              |
              v
Similar Open Complaint Detection
              |
              v
Administrator Reviews Complaint
              |
              v
Complaint Assigned to Department / Staff
              |
              v
Staff Starts Working on the Issue
              |
              v
Staff Updates Resolution Status
              |
              v
Student Confirms Resolution
              |
              v
Complaint Closed and History Recorded
```

Each complaint moves through a structured workflow so that its ownership and progress can be tracked.

## AI and Intelligence Features

The project uses a combination of built-in machine-learning and rule-based techniques to assist complaint management.

### 1. Complaint Category Prediction

A Multinomial Naive Bayes classifier is used to suggest a suitable complaint category based on the complaint text.

### 2. Priority Recommendation

Rule-based keyword analysis is used to suggest complaint priority levels. The recommendation helps administrators review potentially urgent issues.

### 3. Similar Complaint Detection

TF-IDF text vectorization and cosine similarity are used to identify complaints with similar descriptions. Location information can contribute additional similarity weight.

### 4. Optional Gemini Integration

The backend supports an optional Google Gemini integration through an API key configured in the environment.

The built-in AI functionality is available without a Gemini API key.

**Important:** The built-in classifier uses a small sample dataset. Its accuracy has not been established through large-scale benchmark testing. AI results are suggestions and should be reviewed by an administrator rather than treated as final decisions.

## User Roles

| Role | Responsibilities |
|---|---|
| Student | Register, report campus issues, track complaints, and confirm resolution. |
| Administrator | Review complaints, assign staff, manage staff accounts, and monitor analytics. |
| Staff | View assigned tasks, update progress, and resolve complaints. |

Role-based access control ensures that users can access only the operations permitted for their roles.

## Screenshots

The following screenshots demonstrate the application's main interfaces and workflow.

### 1. Login Interface

![Login Interface](docs/screenshots/1-login.png)

### 2. New Complaint Submission

![New Complaint](docs/screenshots/2-new.png)

### 3. Dashboard and Analytics

![Dashboard](docs/screenshots/3-dashboard.png)

### 4. Administrator Complaint Management

![Admin Complaint Management](docs/screenshots/4-admin-complaint.png)

### 5. Staff Task Management

![Staff Interface](docs/screenshots/5-staff.png)

### 6. Closed Complaint

![Closed Complaint](docs/screenshots/6-closed.png)

### 7. Mobile Responsive Interface

![Mobile Interface](docs/screenshots/7-mobile.png)

## Project Structure

```text
AI-Assisted-Campus-Issue-Resolution-System/
|
|-- backend/
|   |-- app/
|   |   |-- main.py
|   |   |-- config.py
|   |   |-- database.py
|   |   |-- models.py
|   |   |-- schemas.py
|   |   |-- security.py
|   |   |-- ai.py
|   |   |-- routers/
|   |       |-- auth.py
|   |       |-- complaints.py
|   |       |-- admin.py
|   |
|   |-- tests/
|   |   |-- test_api.py
|   |
|   |-- requirements.txt
|   |-- seed.py
|   |-- .env.example
|
|-- frontend/
|   |-- src/
|   |   |-- components/
|   |   |-- pages/
|   |   |-- App.tsx
|   |   |-- api.ts
|   |   |-- styles.css
|   |
|   |-- package.json
|   |-- vite.config.ts
|
|-- docs/
|   |-- screenshots/
|
|-- .gitignore
|-- README.md
```

## Installation and Setup

### Prerequisites

Install the following software before running the project:

| Software | Recommended Version |
|---|---|
| Python | 3.11–3.13 |
| Node.js | 20.19+ or 22.12+ |
| PostgreSQL | 14 or later |
| Git | Latest available version |

You should also have access to a PostgreSQL user account and its password.

### 1. Clone the Repository

```bash
git clone https://github.com/shivamjaiswal008/AI-Assisted-Campus-Issue-Resolution-System.git
cd AI-Assisted-Campus-Issue-Resolution-System
```

### 2. Configure the Backend

Open a terminal in the project root:

```bash
cd backend
python -m venv venv
```

Activate the virtual environment on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install the backend dependencies:

```bash
pip install -r requirements.txt
```

Create a local environment file:

```powershell
Copy-Item .env.example .env
```

Configure the required values in `backend/.env`:

```env
DB_PASSWORD=your_postgresql_password
SECRET_KEY=your_long_random_secret_key_of_at_least_32_characters
```

- Replace `DB_PASSWORD` with your PostgreSQL password.
- Set `SECRET_KEY` to a strong, random value containing at least 32 characters.
- Never share your `.env` file or upload it to GitHub.

Keep the other environment settings from `.env.example` unless your local database configuration requires changes.

### 3. Initialize the Database

Ensure that the PostgreSQL service is running.

From the backend directory, execute:

```bash
python seed.py
```

The seed script creates the configured PostgreSQL database if it does not exist, provided the PostgreSQL service is running and the configured database user has permission to create databases. It then creates the required tables and inserts demonstration data.

### 4. Start the Backend Server

From the backend directory:

```bash
python -m uvicorn app.main:app --reload
```

The backend API will be available at:

```text
http://localhost:8000
```

Swagger documentation:

```text
http://localhost:8000/docs
```

Keep the backend terminal running.

### 5. Configure and Start the Frontend

Open a second terminal and navigate to the frontend directory:

```bash
cd frontend
npm install
npm run dev
```

The frontend development server will be available at:

```text
http://localhost:5173
```

### 6. Access the Application

Open the frontend URL in your browser:

```text
http://localhost:5173
```

The backend and frontend must both be running for the application to work correctly.

## Demo Accounts

The following accounts are provided by the database seed script.

**Default demonstration password:** `Campus@123`

| Role | Email |
|---|---|
| Administrator | admin@campus.edu |
| Student | student@campus.edu |
| Student | student2@campus.edu |
| Electrical Staff | electrical@campus.edu |
| Carpentry Staff | carpentry@campus.edu |
| Housekeeping Staff | housekeeping@campus.edu |
| Plumbing Staff | plumbing@campus.edu |
| IT Staff | it@campus.edu |
| General Staff | general@campus.edu |

These credentials are intended only for local demonstration. Change default credentials and use secure secrets before any public deployment.

## API Documentation

The backend is built with FastAPI and provides interactive API documentation through Swagger UI.

After starting the backend, open:

[http://localhost:8000/docs](http://localhost:8000/docs)

The API is organized around authentication, complaint management, and administrative operations.

Main backend modules include:

- Authentication and registration.
- Complaint submission and listing.
- Complaint review and assignment.
- Complaint status workflow.
- Staff account management.
- Notifications and dashboard analytics.

## Database Design

PostgreSQL is used as the primary relational database, with SQLAlchemy handling database models and interactions.

The application includes core entities for:

- **Users:** Stores user account information and roles.
- **Departments:** Represents campus service departments.
- **Complaints:** Stores reported issues and their current state.
- **Status History:** Records complaint status changes.
- **Notifications:** Stores user-related notifications.

The database connection is configured through environment variables.

## Security

The application uses multiple security controls to protect user accounts and API operations:

- Passwords are hashed using scrypt with a randomly generated 16-byte salt.
- Password verification uses constant-time comparison to reduce timing-based information leakage.
- JWT access tokens are signed using the HS256 algorithm.
- JWT access tokens expire after 12 hours.
- Authenticated API operations require a valid JWT.
- Inactive accounts are prevented from accessing authenticated operations.
- Role-based authorization restricts administrative and staff operations to permitted roles.
- Public registration creates student accounts only.
- Sensitive configuration is managed through environment variables.

Never commit `.env` files, database passwords, private API keys, or production secrets to GitHub.

## Testing

The backend test suite is located in:

```text
backend/tests/test_api.py
```

Run backend tests from the backend directory:

```bash
python -m pytest
```

The project includes 12 automatic backend tests.

To build the frontend for production, run this command from the project root:

```bash
npm --prefix ./frontend run build
```

## Current Limitations and Future Scope

The current implementation provides a working foundation for campus complaint management. Possible future improvements include:

- Training and evaluating the classification model on a larger labelled campus complaint dataset.
- Adding WebSocket-based real-time notifications instead of periodic polling.
- Introducing more detailed SLA monitoring and escalation policies.
- Adding advanced analytics and trend visualizations.
- Improving deployment automation and production infrastructure.
- Expanding automated integration and end-to-end testing.

The current application uses periodic polling for notification updates. AI recommendations require human review, and no unverified model accuracy claims are made.

## Team

**Project Team**

- Shivansh Dubey
- Shivam Jaiswal
- Satyam Singh

**Project Supervisor:** Ms. Neha Kulshrestha

**Institution:** Babu Banarasi Das Institute of Technology and Management (BBDITM), Lucknow.

---

*AI-Assisted Campus Issue Resolution & Operational Intelligence System — A centralized approach to smarter campus issue management.*
