import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { compare, hash } from 'bcrypt';
import { randomBytes } from 'crypto';
import { DataSource, Repository } from 'typeorm';
import { UsersService } from '@/modules/users/users.service';
import { UserRole } from '@/modules/users/entities/user.entity';
import { AlumnoService } from '@/modules/alumno/alumno.service';
import { ResponsableLaboratorioService } from '@/modules/responsable-laboratorio/responsable-laboratorio.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { CreateResponsableUserDto } from './dto/create-responsable-user.dto';
import { RefreshToken } from './entities/refresh-token.entity';

const BCRYPT_SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly alumnoService: AlumnoService,
    private readonly responsableService: ResponsableLaboratorioService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly dataSource: DataSource,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
  ) {}

  async register(dto: RegisterDto): Promise<{ accessToken: string }> {
    await this.assertEmailAvailable(dto.email);
    const hashedPassword = await hash(dto.password, BCRYPT_SALT_ROUNDS);

    const user = await this.dataSource.transaction(async (manager) => {
      const created = await this.usersService.create(
        dto.email,
        hashedPassword,
        UserRole.ALUMNO,
        manager,
      );
      await this.alumnoService.create(
        created.id,
        {
          nombre: dto.nombre,
          apellido: dto.apellido,
          legajo: dto.legajo,
          anioEnCurso: dto.anioEnCurso,
        },
        manager,
      );
      return created;
    });

    const accessToken = this.signAccessToken(
      user.id,
      user.email,
      user.rol,
      dto.nombre,
      dto.apellido,
    );
    return { accessToken };
  }

  async registerResponsable(
    dto: CreateResponsableUserDto,
    laboratorioId: string,
  ): Promise<{ id: string; email: string }> {
    await this.assertEmailAvailable(dto.email);
    const hashedPassword = await hash(dto.password, BCRYPT_SALT_ROUNDS);

    return this.dataSource.transaction(async (manager) => {
      const user = await this.usersService.create(
        dto.email,
        hashedPassword,
        UserRole.RESPONSABLE_LABORATORIO,
        manager,
      );
      await this.responsableService.create(
        user.id,
        { nombre: dto.nombre, apellido: dto.apellido, laboratorioId },
        manager,
      );
      return { id: user.id, email: user.email };
    });
  }

  async login(
    dto: LoginDto,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const passwordValid = await compare(dto.password, user.password);
    if (!passwordValid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const laboratorioId = await this.getLaboratorioId(user.id, user.rol);
    const { nombre, apellido } = await this.getNombreApellido(
      user.id,
      user.rol,
    );
    const accessToken = this.signAccessToken(
      user.id,
      user.email,
      user.rol,
      nombre,
      apellido,
      laboratorioId,
    );
    const refreshToken = await this.generateAndStoreRefreshToken(user.id);

    return { accessToken, refreshToken };
  }

  async refresh(refreshTokenPlain: string): Promise<{ accessToken: string }> {
    const now = new Date();
    const candidates = await this.refreshTokenRepository.find({
      relations: ['user'],
    });

    for (const candidate of candidates) {
      if (candidate.expiresAt > now) {
        const isMatch = await compare(refreshTokenPlain, candidate.tokenHash);
        if (isMatch) {
          const laboratorioId = await this.getLaboratorioId(
            candidate.user.id,
            candidate.user.rol,
          );
          const { nombre, apellido } = await this.getNombreApellido(
            candidate.user.id,
            candidate.user.rol,
          );
          const accessToken = this.signAccessToken(
            candidate.user.id,
            candidate.user.email,
            candidate.user.rol,
            nombre,
            apellido,
            laboratorioId,
          );
          return { accessToken };
        }
      }
    }

    throw new UnauthorizedException('Refresh token inválido o expirado');
  }

  async logout(refreshTokenPlain: string): Promise<{ message: string }> {
    const now = new Date();
    const candidates = await this.refreshTokenRepository.find();

    for (const candidate of candidates) {
      if (candidate.expiresAt > now) {
        const isMatch = await compare(refreshTokenPlain, candidate.tokenHash);
        if (isMatch) {
          await this.refreshTokenRepository.delete(candidate.id);
          return { message: 'Sesión cerrada correctamente' };
        }
      }
    }

    throw new UnauthorizedException('Refresh token inválido');
  }

  private async assertEmailAvailable(email: string): Promise<void> {
    if (await this.usersService.emailExists(email)) {
      throw new BadRequestException('El email ya está registrado');
    }
  }

  private async getLaboratorioId(
    usuarioId: string,
    rol: UserRole,
  ): Promise<string | undefined> {
    if (rol !== UserRole.RESPONSABLE_LABORATORIO) return undefined;
    const responsable =
      await this.responsableService.findByUsuarioId(usuarioId);
    return responsable?.laboratorio.id;
  }

  private signAccessToken(
    userId: string,
    email: string,
    role: UserRole,
    nombre: string,
    apellido: string,
    laboratorioId?: string,
  ): string {
    const payload = {
      sub: userId,
      email,
      role,
      nombre,
      apellido,
      ...(laboratorioId && { laboratorioId }),
    };
    return this.jwtService.sign(payload);
  }

  private async getNombreApellido(
    userId: string,
    rol: UserRole,
  ): Promise<{ nombre: string; apellido: string }> {
    if (rol === UserRole.ALUMNO) {
      const alumno = await this.alumnoService.findByUserId(userId);
      return { nombre: alumno.nombre, apellido: alumno.apellido };
    }
    const responsable = await this.responsableService.findByUsuarioId(userId);
    return { nombre: responsable!.nombre, apellido: responsable!.apellido };
  }

  private async generateAndStoreRefreshToken(userId: string): Promise<string> {
    const plainToken = randomBytes(32).toString('hex');
    const tokenHash = await hash(plainToken, BCRYPT_SALT_ROUNDS);

    const expirationDays = this.configService.get<number>(
      'REFRESH_TOKEN_EXPIRATION_DAYS',
      7,
    );
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expirationDays);

    const refreshToken = this.refreshTokenRepository.create({
      user: { id: userId },
      tokenHash,
      expiresAt,
    });
    await this.refreshTokenRepository.save(refreshToken);

    return plainToken;
  }
}
