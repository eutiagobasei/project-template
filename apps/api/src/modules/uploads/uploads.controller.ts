import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes, ApiBody, ApiParam } from '@nestjs/swagger';
import { UploadsService } from './uploads.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { UploadResponseDto } from './dto/upload-response.dto';

interface JwtPayload {
  sub: string;
  email: string;
  role: string;
}

@ApiTags('uploads')
@Controller('uploads')
@ApiBearerAuth()
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload a file' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        folder: {
          type: 'string',
          default: 'general',
        },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'File uploaded successfully', type: UploadResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid file' })
  async upload(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 }), // 10MB
          new FileTypeValidator({
            fileType: /^(image\/(jpeg|png|gif|webp)|application\/pdf|text\/plain)$/,
          }),
        ],
      }),
    )
    file: Express.Multer.File,
    @CurrentUser() user: JwtPayload,
    @Query('folder') folder?: string,
  ): Promise<UploadResponseDto> {
    const upload = await this.uploadsService.upload(file, user.sub, folder);
    return UploadResponseDto.fromEntity(upload);
  }

  @Get()
  @ApiOperation({ summary: 'Get all uploads for current user' })
  @ApiResponse({ status: 200, description: 'Uploads retrieved successfully' })
  async findAll(
    @CurrentUser() user: JwtPayload,
    @Query() pagination: PaginationDto,
  ) {
    const result = await this.uploadsService.findAll(user.sub, pagination);
    return {
      ...result,
      data: result.data.map(UploadResponseDto.fromEntity),
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get upload by ID' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Upload retrieved successfully', type: UploadResponseDto })
  @ApiResponse({ status: 404, description: 'Upload not found' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<UploadResponseDto> {
    const upload = await this.uploadsService.findOne(id, user.sub);
    return UploadResponseDto.fromEntity(upload);
  }

  @Get(':id/presigned')
  @ApiOperation({ summary: 'Get presigned URL for upload' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Presigned URL generated' })
  @ApiResponse({ status: 404, description: 'Upload not found' })
  async getPresignedUrl(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<{ url: string }> {
    const url = await this.uploadsService.getPresignedUrl(id, user.sub);
    return { url };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete upload' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Upload deleted successfully' })
  @ApiResponse({ status: 404, description: 'Upload not found' })
  async delete(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<void> {
    await this.uploadsService.delete(id, user.sub);
  }
}
