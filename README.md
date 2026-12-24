# TestTrack – QA Management System

TestTrack is a web-based QA Management System designed to organize and manage software testing activities in one place. It helps users manage projects, create test cases, execute tests, track bugs, and monitor testing progress through an interactive dashboard.

## Features

- **User Authentication:** Secure registration and login using JWT.
- **Dashboard:** Overview of projects, test cases, executions, and bugs.
- **Project Management:** Create, view, update, and delete projects.
- **Test Case Management:** Create and manage test cases.
- **Test Execution:** Record test execution results and track testing progress.
- **Bug Tracking:** Report, manage, and monitor bugs.
- **Global Search:** Search across projects, test cases, executions, and bugs.
- **Notifications:** Receive notifications about testing activities.
- **Settings:** Update profile, change password, and switch between Light and Dark Mode.
- **Help & Support:** Search FAQs and submit support messages.
- **Responsive UI:** Designed for desktop and mobile screens.

## Tech Stack

**Frontend**
- React.js
- Vite
- React Router
- Axios
- Recharts
- Lucide React

**Backend**
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- Bcrypt.js

## Screenshots

### Login
![Login](screenshots/login.png)

### Dashboard
![Dashboard](screenshots/dashboard.png)

### Projects
![Projects](screenshots/project.png)

### Test Cases
![Test Cases](screenshots/testcases.png)

### Test Execution
![Test Execution](screenshots/testexecution.png)

### Bug Reports
![Bug Reports](screenshots/bugreport.png)

### Notifications
![Notifications](screenshots/notifications.png)

### Light Mode
![Light Mode](screenshots/settings-light.png)

### Dark Mode
![Dark Mode](screenshots/settings-dark.png)

## Project Structure

```text
TestTrack/
│
├── client/          # React frontend
│
├── server/          # Node.js and Express backend
│
├── screenshots/     # Project screenshots
│
├── .gitignore
└── README.md
```

## Installation & Setup

### 1. Clone the repository

```bash
git clone https://github.com/WardaAltaf439/TestTrack.git
cd TestTrack
```

### 2. Setup Backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` folder and configure:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Start the backend:

```bash
npm run dev
```

### 3. Setup Frontend

Open a new terminal:

```bash
cd client
npm install
npm run dev
```

Open the frontend URL displayed by Vite, usually:

`http://localhost:5173`

## Environment Variables

The backend requires the following environment variables:

| Variable | Description |
|---|---|
| PORT | Backend server port |
| MONGO_URI | MongoDB connection string |
| JWT_SECRET | Secret key used for JWT authentication |

See `server/.env.example` for the required variable names.

## Future Improvements

- Organization and team management
- Role-based access control
- Team member invitations
- Test case assignments
- Team activity reports

## Author

**Warda Altaf**

BS Software Engineering Graduate

GitHub: [WardaAltaf439](https://github.com/WardaAltaf439)

---

*TestTrack – Organize Testing. Track Bugs. Improve Quality.*