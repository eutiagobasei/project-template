# Authentication Guide

This guide covers the authentication system implementation.

## Overview

The project uses JWT-based authentication with:
- Access tokens (short-lived)
- Refresh tokens (long-lived, stored in database)
- Role-based access control (RBAC)

## Authentication Flow

```
1. User registers or logs in
2. Server returns access token + refresh token
3. Client stores tokens
4. Client sends access token with requests
5. When access token expires, use refresh token to get new tokens
```

## API Endpoints

### Register

```http
POST /api/v1/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "name": "John Doe",
  "password": "SecurePass123!"
}
```

Response:
```json
{
  "accessToken": "eyJ...",
  "refreshToken": "eyJ...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "USER"
  }
}
```

### Login

```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

### Refresh Token

```http
POST /api/v1/auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJ..."
}
```

### Logout

```http
POST /api/v1/auth/logout
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "refreshToken": "eyJ..."
}
```

### Get Current User

```http
GET /api/v1/auth/me
Authorization: Bearer <access_token>
```

## Protecting Routes

### Using Guards

All routes are protected by default. Use `@Public()` to make them public:

```typescript
import { Public } from '../common/decorators/public.decorator';

@Controller('products')
export class ProductController {
  @Get()
  @Public()
  findAll() {
    // Public endpoint
  }

  @Post()
  create() {
    // Protected endpoint (requires authentication)
  }
}
```

### Role-Based Access

Use the `@Roles()` decorator:

```typescript
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';

@Controller('users')
export class UserController {
  @Get()
  @Roles(Role.ADMIN)
  findAll() {
    // Only ADMIN can access
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  remove() {
    // ADMIN or SUPER_ADMIN can access
  }
}
```

### Getting Current User

Use the `@CurrentUser()` decorator:

```typescript
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('profile')
export class ProfileController {
  @Get()
  getProfile(@CurrentUser() user) {
    return user;
    // { sub: 'user-id', email: 'user@example.com', role: 'USER' }
  }

  @Get('id')
  getProfileId(@CurrentUser('sub') userId: string) {
    return { userId };
  }
}
```

## Frontend Integration

### Storing Tokens

```typescript
// Login
const response = await authApi.login(email, password);
localStorage.setItem('accessToken', response.accessToken);
localStorage.setItem('refreshToken', response.refreshToken);
```

### Making Authenticated Requests

```typescript
const apiClient = {
  get: async (url: string) => {
    const token = localStorage.getItem('accessToken');
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
    return response.json();
  },
};
```

### Handling Token Expiration

```typescript
const apiClient = {
  get: async (url: string) => {
    let response = await this.fetchWithAuth(url);

    if (response.status === 401) {
      // Try to refresh token
      const refreshToken = localStorage.getItem('refreshToken');
      const newTokens = await authApi.refresh(refreshToken);
      localStorage.setItem('accessToken', newTokens.accessToken);
      localStorage.setItem('refreshToken', newTokens.refreshToken);

      // Retry original request
      response = await this.fetchWithAuth(url);
    }

    return response.json();
  },
};
```

## Security Considerations

### Password Requirements

- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number

### Token Security

- Access tokens expire in 7 days (configurable)
- Refresh tokens expire in 30 days
- Refresh tokens are stored hashed in database
- Tokens are revoked on logout

### Configuration

```env
JWT_SECRET=your-super-secret-key-change-in-production
JWT_EXPIRES_IN=7d
```

## Roles

| Role | Description |
|------|-------------|
| USER | Default role, basic access |
| ADMIN | Administrative access |
| SUPER_ADMIN | Full system access |

## Customizing Authentication

### Custom Guard

```typescript
import { Injectable, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class CustomAuthGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext) {
    // Add custom logic
    return super.canActivate(context);
  }
}
```

### Custom Strategy

```typescript
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-custom';

@Injectable()
export class ApiKeyStrategy extends PassportStrategy(Strategy, 'api-key') {
  async validate(req: Request) {
    const apiKey = req.headers['x-api-key'];
    // Validate API key
    return { apiKey };
  }
}
```

## Testing Authentication

```typescript
describe('Auth (e2e)', () => {
  it('should login successfully', () => {
    return request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'user@example.com', password: 'SecurePass123!' })
      .expect(200)
      .expect((res) => {
        expect(res.body.accessToken).toBeDefined();
        expect(res.body.user.email).toBe('user@example.com');
      });
  });

  it('should fail with invalid credentials', () => {
    return request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'user@example.com', password: 'wrong' })
      .expect(401);
  });
});
```
