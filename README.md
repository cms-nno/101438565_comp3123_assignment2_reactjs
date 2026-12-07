# 101438565_comp3123_assignment2_reactjs

This is a full stack MERN Employee Management app for COMP3123 Assignment 2. The React frontend talks through Axios to the secured Assignment 1 backend. That backend now also has employee search, profile picture upload and CORS. Docker Compose runs the whole app.

**Tech:** Node.js, Express, MongoDB/Mongoose, JWT, bcrypt, Helmet, express-rate-limit, express-validator, Winston, Multer, cors · React (Vite), React Router, Axios, Material-UI, TanStack Query, TanStack Table · Docker Compose

## Run with Docker Compose

```bash
git clone https://github.com/cms-nno/101438565_comp3123_assignment2_reactjs.git
cd 101438565_comp3123_assignment2_reactjs
cp .env.example .env        # then set JWT_SECRET in .env
docker compose up --build
```

| Service | URL |
| --- | --- |
| React app | http://localhost:3001 |
| API | http://localhost:3000 |
| Health check | http://localhost:3000/health |
| MongoDB (Compass) | mongodb://localhost:27018/comp3123_assignment2 |

To stop the app, run `docker compose down`.

## API endpoints

Base URL: `http://localhost:3000/api/v1`. The `/emp` routes need `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/user/signup` | Create an account |
| POST | `/user/login` | Log in (username or email) and get a JWT back |
| GET | `/emp/employees` | List your employees |
| GET | `/emp/employees/search?department=&position=` | Search your employees |
| POST | `/emp/employees` | Create an employee |
| GET | `/emp/employees/:eid` | Get one employee |
| PUT | `/emp/employees/:eid` | Update an employee |
| DELETE | `/emp/employees?eid=` | Delete an employee |
| POST | `/emp/employees/:eid/picture` | Upload a profile picture (form-data field `profile_picture`) |
| DELETE | `/emp/employees/:eid/picture` | Remove a profile picture |

Users can only access their own employees. A Postman collection is in `backend/postman/`.

## Project structure

```text
├── docker-compose.yml
├── backend/     Express API: routes, controllers, models, middleware, validators, config, utils, uploads, logs
└── frontend/    React app: src/api, context, hooks, components, pages
```

`EXPLANATION.md` describes how authentication, protected routes, ownership, search, upload, CORS and Docker work.

## AI usage

Generative AI (Claude, Anthropic) helped with this assignment, as the course allows. See the AI Usage Declaration on D2L.
