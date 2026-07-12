import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';

describe('AuthService', () => {
  let service: AuthService;
  let usersService: {
    findByEmail: jest.Mock;
    findById: jest.Mock;
    create: jest.Mock;
  };

  beforeEach(async () => {
    usersService = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        {
          provide: JwtService,
          useValue: { signAsync: jest.fn().mockResolvedValue('signed.jwt.token') },
        },
        {
          provide: ConfigService,
          useValue: { get: jest.fn().mockReturnValue('secret') },
        },
      ],
    }).compile();

    service = module.get(AuthService);
  });

  describe('register', () => {
    it('rejects an already-registered email', async () => {
      usersService.findByEmail.mockResolvedValue({ id: 'u1' });
      await expect(
        service.register({
          name: 'Jane',
          email: 'jane@example.com',
          password: 'secret1',
        }),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('creates a user and returns tokens', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.create.mockResolvedValue({
        id: 'u1',
        name: 'Jane',
        email: 'jane@example.com',
      });

      const result = await service.register({
        name: 'Jane',
        email: 'jane@example.com',
        password: 'secret1',
      });

      expect(result.user.email).toBe('jane@example.com');
      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
      // The stored password must be hashed, never the plaintext.
      expect(usersService.create).toHaveBeenCalledWith(
        expect.objectContaining({ password: expect.not.stringMatching('secret1') }),
      );
    });
  });

  describe('login', () => {
    it('rejects invalid credentials', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      await expect(
        service.login({ email: 'nope@example.com', password: 'wrong' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('returns tokens for valid credentials', async () => {
      const password = 'secret1';
      usersService.findByEmail.mockResolvedValue({
        id: 'u1',
        name: 'Jane',
        email: 'jane@example.com',
        password: await bcrypt.hash(password, 10),
      });

      const result = await service.login({
        email: 'jane@example.com',
        password,
      });
      expect(result.accessToken).toBeDefined();
    });
  });
});
