import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '@/modules/auth/jwt-auth.guard';
import { RolesGuard } from '@/modules/auth/roles.guard';
import { Roles } from '@/modules/auth/roles.decorator';
import { UserRole } from '@/modules/users/entities/user.entity';
import { LaboratorioService } from './laboratorio.service';
import { Laboratorio } from './entities/laboratorio.entity';
import { UpdateLaboratorioDto } from './dto/update-laboratorio.dto';

interface AuthenticatedRequest extends Request {
  user: { laboratorioId?: string };
}

@ApiTags('laboratorios')
@Controller('laboratorios')
export class LaboratorioController {
  constructor(private readonly laboratorioService: LaboratorioService) {}

  @Get()
  @ApiOperation({ summary: 'Listar todos los laboratorios registrados' })
  @ApiResponse({
    status: 200,
    description: 'Lista de laboratorios obtenida exitosamente.',
    type: [Laboratorio],
  })
  findAll(): Promise<Laboratorio[]> {
    return this.laboratorioService.findAll();
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.RESPONSABLE_LABORATORIO)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Editar los datos del laboratorio propio' })
  @ApiResponse({
    status: 200,
    description: 'Laboratorio actualizado.',
    type: Laboratorio,
  })
  @ApiResponse({ status: 403, description: 'No tiene permisos.' })
  updateMine(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateLaboratorioDto,
  ): Promise<Laboratorio> {
    const { laboratorioId } = req.user;
    if (!laboratorioId) {
      throw new ForbiddenException('El usuario no tiene un laboratorio');
    }
    return this.laboratorioService.update(laboratorioId, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un laboratorio por ID' })
  @ApiResponse({
    status: 200,
    description: 'Laboratorio obtenido exitosamente.',
    type: Laboratorio,
  })
  @ApiResponse({ status: 404, description: 'Laboratorio no encontrado.' })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Laboratorio> {
    return this.laboratorioService.findOne(id);
  }
}
