import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { MinioService } from './minio.service';
import { Upload } from '@prisma/client';
import { PaginationDto, createPaginatedResult, PaginatedResult } from '../../common/dto/pagination.dto';

@Injectable()
export class UploadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly minioService: MinioService,
  ) {}

  async upload(
    file: Express.Multer.File,
    userId: string,
    folder = 'general',
  ): Promise<Upload> {
    const { path, url } = await this.minioService.uploadFile(file, folder);

    return this.prisma.upload.create({
      data: {
        filename: path.split('/').pop()!,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        bucket: this.minioService.getBucket(),
        path,
        url,
        userId,
      },
    });
  }

  async findAll(userId: string, pagination: PaginationDto): Promise<PaginatedResult<Upload>> {
    const [data, total] = await Promise.all([
      this.prisma.upload.findMany({
        where: { userId },
        skip: pagination.skip,
        take: pagination.take,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.upload.count({ where: { userId } }),
    ]);

    return createPaginatedResult(data, total, pagination);
  }

  async findOne(id: string, userId: string): Promise<Upload> {
    const upload = await this.prisma.upload.findFirst({
      where: { id, userId },
    });

    if (!upload) {
      throw new NotFoundException(`Upload with ID ${id} not found`);
    }

    return upload;
  }

  async delete(id: string, userId: string): Promise<void> {
    const upload = await this.findOne(id, userId);

    await this.minioService.deleteFile(upload.path);

    await this.prisma.upload.delete({
      where: { id },
    });
  }

  async getPresignedUrl(id: string, userId: string): Promise<string> {
    const upload = await this.findOne(id, userId);
    return this.minioService.getPresignedUrl(upload.path);
  }
}
