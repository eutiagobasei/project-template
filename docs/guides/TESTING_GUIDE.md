# Testing Guide

This guide covers testing practices for the project.

## Test Requirements

- **Minimum coverage**: 80%
- **Test types**: Unit, Integration, E2E

## Running Tests

```bash
# All tests
npm run test

# With coverage
npm run test:cov

# Watch mode
npm run test:watch

# E2E tests
npm run test:e2e
```

## Unit Tests

### Controller Tests

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';

describe('ProductController', () => {
  let controller: ProductController;
  let service: ProductService;

  const mockProduct = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Test Product',
    price: 99.99,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockService = {
    create: jest.fn().mockResolvedValue(mockProduct),
    findAll: jest.fn().mockResolvedValue({
      data: [mockProduct],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    }),
    findOne: jest.fn().mockResolvedValue(mockProduct),
    update: jest.fn().mockResolvedValue(mockProduct),
    remove: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductController],
      providers: [
        { provide: ProductService, useValue: mockService },
      ],
    }).compile();

    controller = module.get<ProductController>(ProductController);
    service = module.get<ProductService>(ProductService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a product', async () => {
      const dto = { name: 'Test', price: 99.99 };
      const result = await controller.create(dto);

      expect(service.create).toHaveBeenCalledWith(dto);
      expect(result.name).toBe(mockProduct.name);
    });
  });

  describe('findOne', () => {
    it('should return a product', async () => {
      const result = await controller.findOne(mockProduct.id);

      expect(service.findOne).toHaveBeenCalledWith(mockProduct.id);
      expect(result.id).toBe(mockProduct.id);
    });
  });
});
```

### Service Tests

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ProductService } from './product.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('ProductService', () => {
  let service: ProductService;
  let prisma: PrismaService;

  const mockProduct = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Test Product',
    price: 99.99,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPrisma = {
    product: {
      create: jest.fn().mockResolvedValue(mockProduct),
      findMany: jest.fn().mockResolvedValue([mockProduct]),
      findUnique: jest.fn().mockResolvedValue(mockProduct),
      update: jest.fn().mockResolvedValue(mockProduct),
      delete: jest.fn().mockResolvedValue(mockProduct),
      count: jest.fn().mockResolvedValue(1),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<ProductService>(ProductService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  describe('findOne', () => {
    it('should return a product', async () => {
      const result = await service.findOne(mockProduct.id);
      expect(result).toEqual(mockProduct);
    });

    it('should throw NotFoundException if not found', async () => {
      mockPrisma.product.findUnique.mockResolvedValueOnce(null);

      await expect(service.findOne('invalid-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    it('should create a product', async () => {
      const dto = { name: 'Test', price: 99.99 };
      const result = await service.create(dto);

      expect(prisma.product.create).toHaveBeenCalledWith({ data: dto });
      expect(result).toEqual(mockProduct);
    });
  });
});
```

## E2E Tests

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Products (e2e)', () => {
  let app: INestApplication;
  let authToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();

    // Get auth token
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@example.com', password: 'admin123' });

    authToken = loginResponse.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /products', () => {
    it('should create a product', () => {
      return request(app.getHttpServer())
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Test Product', price: 99.99 })
        .expect(201)
        .expect((res) => {
          expect(res.body.name).toBe('Test Product');
          expect(res.body.id).toBeDefined();
        });
    });

    it('should fail without auth', () => {
      return request(app.getHttpServer())
        .post('/api/v1/products')
        .send({ name: 'Test Product', price: 99.99 })
        .expect(401);
    });
  });

  describe('GET /products', () => {
    it('should return paginated products', () => {
      return request(app.getHttpServer())
        .get('/api/v1/products')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.data).toBeInstanceOf(Array);
          expect(res.body.meta).toBeDefined();
        });
    });
  });
});
```

## Test Fixtures

Create fixtures for consistent test data:

```typescript
// test/__fixtures__/products.ts
export const productFixtures = {
  valid: {
    name: 'Test Product',
    price: 99.99,
    stock: 100,
    isActive: true,
  },
  invalidPrice: {
    name: 'Invalid Product',
    price: -10,
  },
  minimal: {
    name: 'Minimal Product',
    price: 0,
  },
};
```

## Mocking

### Prisma Mock

```typescript
const mockPrismaService = {
  $connect: jest.fn(),
  $disconnect: jest.fn(),
  product: {
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  },
};
```

### Auth Mock

```typescript
const mockAuthGuard = {
  canActivate: jest.fn().mockReturnValue(true),
};

// In module setup
providers: [
  { provide: APP_GUARD, useValue: mockAuthGuard },
]
```

## Coverage

View coverage report:

```bash
npm run test:cov

# Open report
open apps/api/coverage/lcov-report/index.html
```

## Best Practices

1. **Test one thing per test** - Each test should verify a single behavior
2. **Use descriptive names** - Test names should describe the expected behavior
3. **Follow AAA pattern** - Arrange, Act, Assert
4. **Mock external dependencies** - Database, APIs, etc.
5. **Test edge cases** - Null, empty, invalid inputs
6. **Keep tests isolated** - No dependencies between tests
