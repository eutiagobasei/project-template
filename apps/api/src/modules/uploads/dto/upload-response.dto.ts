import { ApiProperty } from '@nestjs/swagger';
import { Upload } from '@prisma/client';

export class UploadResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: '1704067200000-image.png' })
  filename: string;

  @ApiProperty({ example: 'image.png' })
  originalName: string;

  @ApiProperty({ example: 'image/png' })
  mimeType: string;

  @ApiProperty({ example: 1024 })
  size: number;

  @ApiProperty({ example: 'http://localhost:9000/uploads/general/1704067200000-image.png' })
  url: string;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  createdAt: Date;

  static fromEntity(upload: Upload): UploadResponseDto {
    return {
      id: upload.id,
      filename: upload.filename,
      originalName: upload.originalName,
      mimeType: upload.mimeType,
      size: upload.size,
      url: upload.url,
      createdAt: upload.createdAt,
    };
  }
}
