import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Laboratorio } from './entities/laboratorio.entity';
import { UpdateLaboratorioDto } from './dto/update-laboratorio.dto';

@Injectable()
export class LaboratorioService {
  constructor(
    @InjectRepository(Laboratorio)
    private readonly laboratorioRepository: Repository<Laboratorio>,
  ) {}

  findAll(): Promise<Laboratorio[]> {
    return this.laboratorioRepository.find({ order: { nombre: 'ASC' } });
  }

  async findOne(id: string): Promise<Laboratorio> {
    const lab = await this.laboratorioRepository.findOne({ where: { id } });
    if (!lab) throw new NotFoundException('Laboratorio no encontrado');
    return lab;
  }

  async update(id: string, dto: UpdateLaboratorioDto): Promise<Laboratorio> {
    const lab = await this.findOne(id);
    if (dto.descripcion !== undefined) lab.descripcion = dto.descripcion;
    if (dto.emailContacto !== undefined) lab.emailContacto = dto.emailContacto;
    return this.laboratorioRepository.save(lab);
  }
}
