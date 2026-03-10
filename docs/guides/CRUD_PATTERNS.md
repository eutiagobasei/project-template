# CRUD Patterns

This document describes the patterns used for CRUD operations in this project.

## Architecture

```
Request → Controller → Service → Prisma → Database
                ↓           ↓
           Validation   Business Logic
```

## Module Structure

Each module follows this structure:

```
modules/<name>/
├── <name>.module.ts        # Module definition
├── <name>.controller.ts    # HTTP endpoints
├── <name>.service.ts       # Business logic
├── <name>.controller.spec.ts # Tests
└── dto/
    ├── create-<name>.dto.ts    # Create input
    ├── update-<name>.dto.ts    # Update input
    ├── <name>-response.dto.ts  # Output format
    └── index.ts
```

## Generating a Module

Use the generator for consistent code:

```bash
npm run generate:module -- Product --fields "name:string,price:float,stock:int,isActive:boolean"
```

### Supported Field Types

| Type | Prisma Type | TypeScript Type | Validator |
|------|-------------|-----------------|-----------|
| string | String | string | @IsString() |
| int | Int | number | @IsInt() |
| float | Float | number | @IsNumber() |
| boolean | Boolean | boolean | @IsBoolean() |
| datetime | DateTime | Date | @IsDateString() |
| uuid | String | string | @IsUUID() |
| json | Json | Record<string, unknown> | @IsObject() |

## DTOs

### Create DTO

```typescript
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsNumber } from 'class-validator';

export class CreateProductDto {
  @ApiProperty({ example: 'Product Name' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 99.99 })
  @IsNumber()
  price: number;
}
```

### Update DTO

All fields are optional in update DTOs:

```typescript
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsNumber } from 'class-validator';

export class UpdateProductDto {
  @ApiPropertyOptional({ example: 'Updated Name' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ example: 149.99 })
  @IsNumber()
  @IsOptional()
  price?: number;
}
```

### Response DTO

Transform entities to safe response format:

```typescript
export class ProductResponseDto {
  id: string;
  name: string;
  price: number;
  createdAt: Date;
  updatedAt: Date;

  static fromEntity(entity: Product): ProductResponseDto {
    return {
      id: entity.id,
      name: entity.name,
      price: entity.price,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }
}
```

## Controller

```typescript
@ApiTags('products')
@Controller('products')
@ApiBearerAuth()
export class ProductController {
  constructor(private readonly service: ProductService) {}

  @Post()
  @ApiOperation({ summary: 'Create product' })
  async create(@Body() dto: CreateProductDto): Promise<ProductResponseDto> {
    const product = await this.service.create(dto);
    return ProductResponseDto.fromEntity(product);
  }

  @Get()
  @ApiOperation({ summary: 'List products' })
  async findAll(@Query() pagination: PaginationDto) {
    const result = await this.service.findAll(pagination);
    return {
      ...result,
      data: result.data.map(ProductResponseDto.fromEntity),
    };
  }

  @Get(':id')
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    const product = await this.service.findOne(id);
    return ProductResponseDto.fromEntity(product);
  }

  @Patch(':id')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductDto,
  ) {
    const product = await this.service.update(id, dto);
    return ProductResponseDto.fromEntity(product);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.service.remove(id);
  }
}
```

## Service

```typescript
@Injectable()
export class ProductService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateProductDto): Promise<Product> {
    return this.prisma.product.create({ data: dto });
  }

  async findAll(pagination: PaginationDto): Promise<PaginatedResult<Product>> {
    const [data, total] = await Promise.all([
      this.prisma.product.findMany({
        skip: pagination.skip,
        take: pagination.take,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.product.count(),
    ]);

    return createPaginatedResult(data, total, pagination);
  }

  async findOne(id: string): Promise<Product> {
    const product = await this.prisma.product.findUnique({ where: { id } });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    return product;
  }

  async update(id: string, dto: UpdateProductDto): Promise<Product> {
    await this.findOne(id); // Verify exists

    return this.prisma.product.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id); // Verify exists
    await this.prisma.product.delete({ where: { id } });
  }
}
```

## Pagination

Use the built-in pagination:

```typescript
// Request: GET /products?page=2&limit=20

const result = await service.findAll({ page: 2, limit: 20 });

// Response:
{
  "data": [...],
  "meta": {
    "total": 100,
    "page": 2,
    "limit": 20,
    "totalPages": 5,
    "hasNextPage": true,
    "hasPrevPage": true
  }
}
```

## Error Handling

Errors are automatically formatted by the global exception filter:

```json
{
  "statusCode": 404,
  "message": "Product with ID xyz not found",
  "error": "Not Found",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "path": "/api/v1/products/xyz"
}
```

## Testing

Each controller should have tests:

```typescript
describe('ProductController', () => {
  let controller: ProductController;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      controllers: [ProductController],
      providers: [ProductService, { provide: PrismaService, useValue: mockPrisma }],
    }).compile();

    controller = module.get(ProductController);
  });

  it('should create a product', async () => {
    const dto = { name: 'Test', price: 99.99 };
    const result = await controller.create(dto);
    expect(result.name).toBe(dto.name);
  });
});
```
