# 101438565_comp3123_assignment2_reactjs

COMP3123 Assignment 2 is a full stack MERN Employee Management app with these parts:

* **Backend:** the secured Assignment 1 API (Node.js, Express 5, MongoDB/Mongoose). It now also has search, profile picture upload and CORS.
* **Frontend:** React (Vite), React Router, Axios, Material-UI, TanStack Query and TanStack Table.
* **Deployment:** Docker Compose runs three containers: MongoDB, the backend and the frontend served by nginx.

Only the backend connects to MongoDB. The frontend talks to the backend over HTTP through Axios.

---

## 1. Features

| Area | What it does |
| --- | --- |
| Authentication | Sign up and log in with a username or email. JWT is stored in `localStorage` and sent as `Authorization: Bearer <token>` |
| Protected routes | `/employees/**` pages redirect to `/login` when you are not logged in. After login you return to the page you wanted |
| Employees | List (sortable and paginated with TanStack Table), view, add, edit, delete with a confirmation dialog |
| Ownership | Each user sees and changes **only their own** employees. The server enforces this |
| Search | Search by **department** and/or **position**. Matching is partial and ignores case. The search is kept in the URL (`?department=IT`) |
| Profile picture | Upload a JPEG, PNG or WEBP image (max 2 MB) with a preview and a progress bar. You can replace or remove it, and it is deleted along with the employee |
| Error handling | Field-level validation messages, plus clear messages for 401 (session expired → logout), 404, 413, 429 (rate limit, with the "try again in …" wait time) and server/network errors |
| Security (kept from A1) | bcrypt hashing, JWT, Helmet, rate limiting (100 req / 15 min / IP), express-validator, Winston logging, `/health` |

---

## 2. Run with Docker Compose (recommended)

**Requirements:** Docker Desktop.

```bash
git clone https://github.com/cms-nno/101438565_comp3123_assignment2_reactjs.git
cd 101438565_comp3123_assignment2_reactjs

# 1. Create the environment file and set a JWT secret
cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
#    then edit .env and replace JWT_SECRET

# 2. Build and start everything
docker compose up --build
```

| Service | URL |
| --- | --- |
| React app | <http://localhost:3001> |
| API | <http://localhost:3000> |
| Health check | <http://localhost:3000/health> |
| MongoDB (Compass, optional) | `mongodb://localhost:27018/comp3123_assignment2` |

To stop the app, run `docker compose down`. To also delete the database and uploaded pictures, run `docker compose down -v`.

### Containers

```text
 Browser ──► http://localhost:3001  ──► [frontend]  nginx serving the React build
    │
    └──────► http://localhost:3000  ──► [backend]   Express API ──► mongodb://mongo:27017 ──► [mongo]
                                         (uploads volume)                                  (mongo_data volume)
```

* The three containers share a Compose network, so the backend reaches the database at the host name `mongo`.
* The React code runs in the **browser**, which reaches the API through the published port `localhost:3000`. That's why `VITE_API_URL` is `http://localhost:3000` and not `http://backend:3000`.
* Start order is controlled with health checks: `mongo` must be healthy before `backend` starts, and `backend` must be healthy before `frontend` starts.

---

## 3. Run without Docker (development)

You need Node.js 20+ and MongoDB running locally.

```bash
# Backend
cd backend
cp .env.example .env        # set JWT_SECRET; MONGODB_URI uses comp3123_assignment2
npm install
npm run dev                 # http://localhost:3000

# Frontend (second terminal)
cd frontend
cp .env.example .env        # VITE_API_URL=http://localhost:3000
npm install
npm run dev                 # http://localhost:5173
```

---

## 4. API reference

Base URL: `http://localhost:3000/api/v1`. Every `/emp` endpoint needs the header `Authorization: Bearer <token>`.

| Method | Endpoint | Description | Success |
| --- | --- | --- | --- |
| POST | `/user/signup` | Create an account | 201 |
| POST | `/user/login` | Log in with `username` **or** `email` plus `password` and get a JWT back | 200 |
| GET | `/emp/employees` | List your employees | 200 |
| GET | `/emp/employees/search?department=&position=` | **New.** Search your employees (at least one parameter, partial match, case-insensitive) | 200 |
| POST | `/emp/employees` | Create an employee | 201 |
| GET | `/emp/employees/:eid` | Get one employee | 200 |
| PUT | `/emp/employees/:eid` | Update an employee | 200 |
| DELETE | `/emp/employees?eid=` | Delete an employee and its picture | 204 |
| POST | `/emp/employees/:eid/picture` | **New.** Upload a picture (`multipart/form-data`, field `profile_picture`) | 200 |
| DELETE | `/emp/employees/:eid/picture` | **New.** Remove the picture | 200 |
| GET | `/uploads/<file>` | **New.** Serves uploaded pictures | 200 |
| GET | `/health` | Health check (includes the database state) | 200 |

A Postman collection is included at `backend/postman/COMP3123_Assignment2.postman_collection.json`.

### Error responses

| Status | When |
| --- | --- |
| 400 | Validation failed, invalid ID, wrong file type, or the file is not really an image |
| 401 | Token missing, invalid or expired. Also returned for a wrong login |
| 404 | Employee not found **or owned by another user** (the API doesn't reveal which) |
| 409 | Username or email already exists |
| 413 | Image larger than 2 MB |
| 429 | Rate limit reached (`Retry-After` header) |
| 500 / 503 | Server error / database unavailable |

---

## 5. Project structure

```text
101438565_comp3123_assignment2_reactjs/
├── docker-compose.yml
├── .env.example
├── README.md
├── EXPLANATION.md            how everything works (evaluation notes)
├── backend/
│   ├── Dockerfile
│   ├── .env.example
│   ├── server.js             app setup: CORS, Helmet, static uploads, rate limit, routes
│   ├── config/               db.js, logger.js, cors.js
│   ├── controllers/          userController.js, employeeController.js
│   ├── middleware/           auth.js (JWT), upload.js (Multer)
│   ├── models/               User.js, Employee.js (+ profile_picture)
│   ├── routes/               userRoutes.js, employeeRoutes.js
│   ├── validators/           userValidators.js, employeeValidators.js
│   ├── utils/                fileUtils.js (regex escaping, image checks, file deletion)
│   ├── postman/              Postman collection
│   ├── tests/                Jest model tests
│   ├── uploads/              profile pictures (Docker volume)
│   └── logs/                 application.log, error.log
└── frontend/
    ├── Dockerfile            multi-stage: Vite build -> nginx
    ├── nginx.conf
    ├── .env.example
    └── src/
        ├── api/              axiosClient.js (interceptors), authApi.js, employeeApi.js
        ├── context/          AuthContext.jsx, NotificationContext.jsx
        ├── hooks/            useEmployees.js (TanStack Query)
        ├── components/       ProtectedRoute, Layout, EmployeeForm, ...
        ├── pages/            Login, Signup, EmployeeList, Add/Edit/Details, NotFound
        └── utils/            errors.js, format.js
```

---

## 6. Screenshots

Add your screenshots to `docs/screenshots/` and link them here. Suggested set: signup, login, employee list, search results, add employee with picture, details, edit, delete confirmation, a validation error, a 401 redirect, `docker compose ps`, and MongoDB Compass showing `comp3123_assignment2`.

---

## 7. AI usage

Generative AI (Claude, Anthropic) helped with this assignment, as the course allows. Details are in the AI Usage Declaration submitted on D2L.
