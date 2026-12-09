import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateIf,
} from 'class-validator';

export class UpdateLaboratorioDto {
  @ApiPropertyOptional({ example: 'Laboratorio de Ensayos y Materiales' })
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  descripcion?: string;

  @ApiPropertyOptional({
    example: 'laben@frlp.utn.edu.ar',
    nullable: true,
    description: 'Enviar null para quitar el email de contacto',
  })
  @IsOptional()
  @IsEmail()
  emailContacto?: string | null;
}
