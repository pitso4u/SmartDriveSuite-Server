# Server Admin Dashboard

A comprehensive React-based admin dashboard for managing the MasterCreatorSDTS server endpoints.

## Features

- **Dashboard Overview**: Real-time statistics and charts
- **Learner Management**: CRUD operations for learner accounts
- **Instructor Management**: Manage instructor profiles and assignments
- **Schedule Management**: Handle training schedules and appointments
- **Question Management**: Manage training questions and assessments
- **Progress Tracking**: Monitor learner progress and performance
- **Package Management**: Handle learner packages and subscriptions
- **Controls Management**: Manage training controls and exercises
- **Signs Management**: Handle traffic signs and road markings
- **Rules Management**: Manage traffic rules and regulations
- **Settings**: Configure system settings and preferences

## Tech Stack

- **Frontend**: React 18 with Vite
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Charts**: Recharts
- **HTTP Client**: Axios
- **Notifications**: React Hot Toast
- **Forms**: React Hook Form
- **Routing**: React Router DOM

## Installation

1. Navigate to the admin app directory:
```bash
cd Server/admin-app
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The admin app will be available at `http://localhost:3001`

## Configuration

### Dynamic Server IP Discovery

The admin app features **automatic server discovery** that handles dynamic IP address changes. When you first login:

1. **Automatic Discovery**: Click "Auto-Discover Server" to automatically scan and find the server
2. **Manual Entry**: Or manually enter the server IP address if you know it

The server IP is stored in localStorage and automatically used for all API requests. You can change it anytime from **Settings → Network & Server**.

### Development Proxy (Optional)

For development, you can optionally set the `VITE_SERVER_IP` environment variable:

```bash
VITE_SERVER_IP=192.168.0.153 npm run dev
```

This sets the Vite proxy target, but the app will still use runtime auto-discovery for API calls.

See [NETWORK_CONFIGURATION.md](NETWORK_CONFIGURATION.md) for detailed information about network setup and troubleshooting.

## API Endpoints

The admin app communicates with the following server endpoints:

### Authentication
- `POST /api/auth/login` - Admin login
- `POST /api/auth/logout` - Admin logout
- `GET /api/auth/profile` - Get admin profile

### Learners
- `GET /api/learners` - Get all learners
- `POST /api/learners` - Create new learner
- `PUT /api/learners/:id` - Update learner
- `DELETE /api/learners/:id` - Delete learner

### Instructors
- `GET /api/instructors` - Get all instructors
- `POST /api/instructors` - Create new instructor
- `PUT /api/instructors/:id` - Update instructor
- `DELETE /api/instructors/:id` - Delete instructor

### Schedules
- `GET /api/schedules` - Get all schedules
- `POST /api/schedules` - Create new schedule
- `PUT /api/schedules/:id` - Update schedule
- `DELETE /api/schedules/:id` - Delete schedule

### Questions
- `GET /api/questions` - Get all questions
- `POST /api/questions` - Create new question
- `PUT /api/questions/:id` - Update question
- `DELETE /api/questions/:id` - Delete question

### Progress Tracking
- `GET /api/progress-tracking` - Get all progress records
- `POST /api/progress-tracking` - Create new progress record
- `PUT /api/progress-tracking/:id` - Update progress record
- `DELETE /api/progress-tracking/:id` - Delete progress record

### Packages
- `GET /api/learner-packages` - Get all packages
- `POST /api/learner-packages` - Create new package
- `PUT /api/learner-packages/:id` - Update package
- `DELETE /api/learner-packages/:id` - Delete package

### Controls
- `GET /api/controls` - Get all controls
- `POST /api/controls` - Create new control
- `PUT /api/controls/:id` - Update control
- `DELETE /api/controls/:id` - Delete control

### Signs
- `GET /api/signs` - Get all signs
- `POST /api/signs` - Create new sign
- `PUT /api/signs/:id` - Update sign
- `DELETE /api/signs/:id` - Delete sign

### Rules
- `GET /api/rules` - Get all rules
- `POST /api/rules` - Create new rule
- `PUT /api/rules/:id` - Update rule
- `DELETE /api/rules/:id` - Delete rule

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics
- `GET /api/dashboard/total` - Get total learners count
- `GET /api/dashboard/packages/active/count` - Get active packages count
- `GET /api/dashboard/debug/schemas` - Get database schemas

### Settings
- `GET /api/settings` - Get system settings
- `PUT /api/settings` - Update system settings

## Project Structure

```
admin-app/
├── src/
│   ├── components/
│   │   └── Layout.jsx          # Main layout with sidebar
│   ├── lib/
│   │   └── api.js              # API client configuration
│   ├── pages/
│   │   ├── Dashboard.jsx       # Dashboard overview
│   │   ├── Learners.jsx        # Learner management
│   │   ├── Instructors.jsx     # Instructor management
│   │   ├── Schedules.jsx       # Schedule management
│   │   ├── Questions.jsx       # Question management
│   │   ├── Progress.jsx        # Progress tracking
│   │   ├── Packages.jsx        # Package management
│   │   ├── Controls.jsx        # Controls management
│   │   ├── Signs.jsx           # Signs management
│   │   ├── Rules.jsx           # Rules management
│   │   ├── Settings.jsx        # Settings management
│   │   └── Login.jsx           # Login page
│   ├── App.jsx                 # Main app component
│   ├── main.jsx                # App entry point
│   └── index.css               # Global styles
├── package.json                # Dependencies and scripts
├── vite.config.js              # Vite configuration
├── tailwind.config.js          # Tailwind CSS configuration
└── README.md                   # This file
```

## Usage

1. **Login**: Access the admin dashboard by logging in with admin credentials
2. **Navigation**: Use the sidebar to navigate between different sections
3. **Data Management**: Each section provides CRUD operations for managing data
4. **Search**: Use the search functionality to filter data
5. **Settings**: Configure system settings in the Settings section

## Development

### Adding New Features

1. Create new page components in `src/pages/`
2. Add API endpoints in `src/lib/api.js`
3. Update routing in `src/App.jsx`
4. Add navigation items in `src/components/Layout.jsx`

### Styling

The app uses Tailwind CSS for styling. Custom styles can be added in `src/index.css`.

### API Integration

All API calls are handled through the `endpoints` object in `src/lib/api.js`. The API client includes:
- Request/response interceptors
- Error handling
- Authentication token management
- Toast notifications

## Building for Production

To build the admin app for production:

```bash
npm run build
```

The built files will be in the `dist/` directory.

## Troubleshooting

### Common Issues

1. **API Connection Error**: Ensure the main server is running on port 3003
2. **Authentication Issues**: Check if the admin token is properly stored
3. **CORS Errors**: Verify the proxy configuration in `vite.config.js`

### Debug Mode

Enable debug mode by setting `NODE_ENV=development` in the environment variables.

## Contributing

1. Follow the existing code structure and patterns
2. Use consistent naming conventions
3. Add proper error handling
4. Include loading states for better UX
5. Test all CRUD operations

## License

This project is part of the MasterCreatorSDTS system.
