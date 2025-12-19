# Backend Refactoring Documentation

## Overview
The backend has been successfully refactored from a monolithic structure to a modular, well-organized architecture with proper separation of concerns.

## New Directory Structure

```
backend_bgg_analytics/src/
├── lib/           # Core infrastructure components
│   ├── http.js    # HTTP client with BGG API rate limiting and retries
│   ├── database.js # Database connection and schema management
│   └── cache.js   # Caching layer with TTL support
├── services/      # Business logic layer
│   ├── bgg-api.js # BGG API integration and data parsing
│   └── game.js    # Game-related business logic and statistics
├── config/        # Configuration and data
│   └── publishers.js # Publisher configuration with helper functions
├── routes/        # API endpoint handlers
│   ├── health.js  # Health check endpoints
│   ├── publishers.js # Publisher-related routes
│   ├── games.js   # Game-related routes
│   ├── debug.js   # Debug and testing routes
│   └── index.js   # Centralized route registration
└── index.js       # Main server file (simplified)
```

## Key Improvements

### 1. **Separation of Concerns**
- **Routes**: Handle HTTP requests/responses and validation
- **Services**: Contain business logic and data processing
- **Lib**: Provide core infrastructure utilities
- **Config**: Store configuration data and helpers

### 2. **Lazy Loading Architecture**
- All singletons use lazy initialization to prevent startup crashes
- Services are only instantiated when actually needed
- Proper dependency injection for better testability

### 3. **Enhanced Error Handling**
- Centralized error handling with appropriate HTTP status codes
- Better error messages and logging
- Graceful fallbacks and validation

### 4. **Backward Compatibility**
- All original API endpoints remain functional
- Maintained compatibility exports for smooth migration
- No breaking changes to external API contracts

### 5. **New Features Added**
- Game statistics calculation service
- Game search and filtering capabilities
- Enhanced publisher management with helper functions
- Improved caching with better key management

## API Endpoints

All original endpoints are preserved and working:

- `GET /api/health` - Health check
- `GET /api/publishers` - Get all publishers
- `GET /api/games/details?publisherId=huch` - Get game details for publisher
- `GET /api/debug/bgg-ping` - Test BGG API connectivity

## Service Layer Features

### GameService
- `getGameDetailsForPublisher(publisherId)` - Get games with caching
- `getGameStatistics(publisherId)` - Calculate ratings, rankings, distributions
- `searchGames(publisherId, criteria)` - Filter games by various criteria

### BggApiService  
- `fetchThingStatsByIds(ids)` - Fetch and parse BGG game data
- `testConnection()` - Test BGG API connectivity
- Rate limiting and retry logic built-in

### Configuration Management
- Publisher data centralized in `config/publishers.js`
- Helper functions for validation and API formatting
- Easy to extend with new publishers

## Development Notes

- Server runs on http://localhost:5179 (configurable via PORT env var)
- All services use lazy initialization to prevent module loading issues
- BGG API token required in `.env` file as `BGG_BEARER_TOKEN`
- SQLite database for caching stored in `data/cache.sqlite`

## Future Extensibility

The new architecture makes it easy to:
- Add new API routes in the `routes/` directory
- Extend business logic in the `services/` layer
- Add new infrastructure components in `lib/`
- Configure new data sources in `config/`
- Implement comprehensive testing with dependency injection
