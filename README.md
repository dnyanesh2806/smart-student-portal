# Student Portfolio & Placement Portal

A ready-to-host student portfolio and campus placement portal built with HTML, CSS, JavaScript, MongoDB, Express for local development, and Netlify Functions for deployment.

## Features

- MongoDB-backed student profiles, jobs, applications, and dashboard stats
- Student profile creation with branch, year, CGPA, skills, portfolio URL, and status
- Placement drive posting for company roles, package, location, and eligibility
- Responsive CSS design with image-backed hero, portfolio, and form sections
- Seed script with sample student and placement data
- Netlify-ready serverless API under `/api/*`

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create an environment file:

   ```bash
   copy .env.example .env
   ```

3. Start MongoDB locally or use a MongoDB Atlas connection string in `.env`.

4. Add sample data:

   ```bash
   npm run seed
   ```

5. Start the portal:

   ```bash
   npm start
   ```

6. Open `http://localhost:3000`.

## Deploy on Netlify

1. Push this project to GitHub.
2. Create a MongoDB Atlas database and copy your connection string.
3. In Netlify, create a new site from the repository.
4. Use these build settings:

   ```text
   Build command: leave blank
   Publish directory: public
   Functions directory: netlify/functions
   ```

5. Add these Netlify environment variables:

   ```text
   MONGODB_URI=your MongoDB Atlas connection string
   DB_NAME=student_placement_portal
   ```

6. Deploy the site. The frontend calls `/api/*`, and Netlify redirects those requests to the serverless backend.

## API Routes

- `GET /api/health`
- `GET /api/dashboard`
- `GET /api/students`
- `POST /api/students`
- `GET /api/jobs`
- `POST /api/jobs`
- `POST /api/applications`

## MongoDB Collections

- `students`
- `jobs`
- `applications`

The server creates basic indexes when it starts.
