import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { Booking } from './entities/booking.entity';
import { BookingStatus } from './enums/booking-status.enum';
import { ServicesService } from '../services/services.service';

describe('BookingsService', () => {
  let service: BookingsService;
  let repo: {
    createQueryBuilder: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    findOne: jest.Mock;
  };
  let servicesService: { findOne: jest.Mock };

  const futureDate = () => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d.toISOString().slice(0, 10); // YYYY-MM-DD
  };

  beforeEach(async () => {
    repo = {
      createQueryBuilder: jest.fn(),
      create: jest.fn((x) => x),
      save: jest.fn((x) => Promise.resolve({ id: 'booking-1', ...x })),
      findOne: jest.fn(),
    };
    servicesService = { findOne: jest.fn().mockResolvedValue({ id: 'svc-1' }) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BookingsService,
        { provide: getRepositoryToken(Booking), useValue: repo },
        { provide: ServicesService, useValue: servicesService },
      ],
    }).compile();

    service = module.get(BookingsService);
  });

  describe('create', () => {
    const baseDto = {
      customerName: 'John',
      customerEmail: 'john@example.com',
      customerPhone: '+94771234567',
      serviceId: 'svc-1',
      bookingDate: futureDate(),
      bookingTime: '14:30',
    };

    it('creates a booking for a valid future slot', async () => {
      repo.findOne.mockResolvedValue(null); // no clashing booking
      const result = await service.create(baseDto as any);

      expect(servicesService.findOne).toHaveBeenCalledWith('svc-1');
      expect(result.status).toBe(BookingStatus.PENDING);
    });

    it('throws NotFound when the service does not exist', async () => {
      servicesService.findOne.mockRejectedValue(new NotFoundException());
      await expect(service.create(baseDto as any)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('rejects bookings in the past', async () => {
      const dto = { ...baseDto, bookingDate: '2000-01-01' };
      await expect(service.create(dto as any)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects duplicate bookings for the same slot', async () => {
      repo.findOne.mockResolvedValue({ id: 'existing' }); // slot taken
      await expect(service.create(baseDto as any)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });
  });

  describe('updateStatus', () => {
    it('prevents changing a cancelled booking to another status', async () => {
      repo.findOne.mockResolvedValue({
        id: 'b1',
        status: BookingStatus.CANCELLED,
      });
      await expect(
        service.updateStatus('b1', { status: BookingStatus.COMPLETED }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('allows a valid status transition', async () => {
      repo.findOne.mockResolvedValue({
        id: 'b1',
        status: BookingStatus.PENDING,
      });
      const result = await service.updateStatus('b1', {
        status: BookingStatus.CONFIRMED,
      });
      expect(result.status).toBe(BookingStatus.CONFIRMED);
    });
  });

  describe('cancel', () => {
    it('cancels a pending booking', async () => {
      repo.findOne.mockResolvedValue({
        id: 'b1',
        status: BookingStatus.PENDING,
      });
      const result = await service.cancel('b1');
      expect(result.status).toBe(BookingStatus.CANCELLED);
    });

    it('does not cancel a completed booking', async () => {
      repo.findOne.mockResolvedValue({
        id: 'b1',
        status: BookingStatus.COMPLETED,
      });
      await expect(service.cancel('b1')).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });
});
