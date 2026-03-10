import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as Minio from 'minio';

@Injectable()
export class MinioService implements OnModuleInit {
  private readonly logger = new Logger(MinioService.name);
  private client: Minio.Client;
  private readonly bucket: string;

  constructor(private readonly configService: ConfigService) {
    this.bucket = this.configService.get<string>('MINIO_BUCKET', 'uploads');

    this.client = new Minio.Client({
      endPoint: this.configService.get<string>('MINIO_ENDPOINT', 'localhost'),
      port: this.configService.get<number>('MINIO_PORT', 9000),
      useSSL: this.configService.get<string>('MINIO_USE_SSL', 'false') === 'true',
      accessKey: this.configService.get<string>('MINIO_ACCESS_KEY', 'minioadmin'),
      secretKey: this.configService.get<string>('MINIO_SECRET_KEY', 'minioadmin'),
    });
  }

  async onModuleInit() {
    await this.ensureBucketExists();
  }

  private async ensureBucketExists(): Promise<void> {
    try {
      const exists = await this.client.bucketExists(this.bucket);

      if (!exists) {
        await this.client.makeBucket(this.bucket);
        this.logger.log(`Bucket '${this.bucket}' created successfully`);

        // Set public read policy for the bucket
        const policy = {
          Version: '2012-10-17',
          Statement: [
            {
              Effect: 'Allow',
              Principal: { AWS: ['*'] },
              Action: ['s3:GetObject'],
              Resource: [`arn:aws:s3:::${this.bucket}/*`],
            },
          ],
        };

        await this.client.setBucketPolicy(this.bucket, JSON.stringify(policy));
      }
    } catch (error) {
      this.logger.error(`Failed to ensure bucket exists: ${error}`);
    }
  }

  async uploadFile(
    file: Express.Multer.File,
    path: string,
  ): Promise<{ path: string; url: string }> {
    const filePath = `${path}/${Date.now()}-${file.originalname}`;

    await this.client.putObject(this.bucket, filePath, file.buffer, file.size, {
      'Content-Type': file.mimetype,
    });

    const url = this.getPublicUrl(filePath);

    return { path: filePath, url };
  }

  async deleteFile(path: string): Promise<void> {
    await this.client.removeObject(this.bucket, path);
  }

  async getPresignedUrl(path: string, expirySeconds = 3600): Promise<string> {
    return this.client.presignedGetObject(this.bucket, path, expirySeconds);
  }

  getPublicUrl(path: string): string {
    const endpoint = this.configService.get<string>('MINIO_ENDPOINT', 'localhost');
    const port = this.configService.get<number>('MINIO_PORT', 9000);
    const useSSL = this.configService.get<string>('MINIO_USE_SSL', 'false') === 'true';
    const protocol = useSSL ? 'https' : 'http';

    return `${protocol}://${endpoint}:${port}/${this.bucket}/${path}`;
  }

  getBucket(): string {
    return this.bucket;
  }
}
