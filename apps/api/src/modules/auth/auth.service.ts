import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Injectable } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService
  ) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { username: dto.username }
    });

    if (!user || user.status !== 'active') {
      throw new UnauthorizedException('用户名或密码错误');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);

    if (!isPasswordValid) {
      throw new UnauthorizedException('用户名或密码错误');
    }

    const payload = {
      sub: user.id.toString(),
      username: user.username,
      roleCode: user.roleCode
    };

    return {
      accessToken: await this.jwtService.signAsync(payload),
      user: this.serializeUser(user)
    };
  }

  async getCurrentUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: BigInt(userId) }
    });

    if (!user || user.status !== 'active') {
      throw new UnauthorizedException('登录已失效');
    }

    return this.serializeUser(user);
  }

  private serializeUser(user: {
    id: bigint;
    username: string;
    displayName: string | null;
    roleCode: string;
    status: string;
  }) {
    return {
      id: user.id.toString(),
      username: user.username,
      displayName: user.displayName,
      roleCode: user.roleCode,
      status: user.status
    };
  }
}
