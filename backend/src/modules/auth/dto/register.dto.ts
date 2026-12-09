import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsInt, IsString, Min, MinLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'juan@utn.edu.ar', description: 'Email del usuario' })
  @IsEmail()
  email!: string;

  @ApiProperty({
    example: 'password123',
    minLength: 8,
    description: 'Contraseña (mínimo 8 caracteres)',
  })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiProperty({ example: 'Juan', description: 'Nombre del usuario' })
  @IsString()
  nombre!: string;

  @ApiProperty({ example: 'Pérez', description: 'Apellido del usuario' })
  @IsString()
  apellido!: string;

  @ApiProperty({ example: '12345', description: 'Legajo universitario' })
  @IsString()
  legajo!: string;

  @ApiProperty({
    example: 3,
    description: 'Año de la carrera que está cursando',
  })
  @IsInt()
  @Min(1)
  anioEnCurso!: number;
}
