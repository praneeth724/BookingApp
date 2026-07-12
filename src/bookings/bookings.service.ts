import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { PaginatedResponse } from '../common/dto/paginated-response.dto';
import { ServicesService } from '../services/services.service';
import { Booking } from './entities/booking.entity';
import { BookingStatus } from './enums/booking-status.enum';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto';
import { QueryBookingDto } from './dto/query-booking.dto';

@Injectable()
export class BookingsService {
  constructor(
    @InjectRepository(Booking)
    private readonly bookingsRepository: Repository<Booking>,
    private readonly servicesService: ServicesService,
  ) {}

  async create(dto: CreateBookingDto): Promise<Booking> {
    // Business rule: a booking must belong to an existing service.
    // findOne throws NotFoundException if the service does not exist.
    await this.servicesService.findOne(dto.serviceId);

    // Business rule: booking dates/times cannot be in the past.
    this.assertNotInPast(dto.bookingDate, dto.bookingTime);

    // Bonus: prevent duplicate active bookings for the same slot.
    await this.assertSlotAvailable(dto.serviceId, dto.bookingDate, dto.bookingTime);

    const booking = this.bookingsRepository.create({
      ...dto,
      status: BookingStatus.PENDING,
    });
    return this.bookingsRepository.save(booking);
  }

  async findAll(query: QueryBookingDto): Promise<PaginatedResponse<Booking>> {
    const qb = this.bookingsRepository
      .createQueryBuilder('booking')
      .leftJoinAndSelect('booking.service', 'service');

    if (query.status) {
      qb.andWhere('booking.status = :status', { status: query.status });
    }

    if (query.serviceId) {
      qb.andWhere('booking.service_id = :serviceId', {
        serviceId: query.serviceId,
      });
    }

    if (query.search) {
      qb.andWhere(
        '(LOWER(booking.customer_name) LIKE LOWER(:search) OR LOWER(booking.customer_email) LIKE LOWER(:search))',
        { search: `%${query.search}%` },
      );
    }

    qb.orderBy('booking.created_at', 'DESC').skip(query.skip).take(query.limit);

    const [items, total] = await qb.getManyAndCount();
    return new PaginatedResponse(items, total, query.page, query.limit);
  }

  async findOne(id: string): Promise<Booking> {
    const booking = await this.bookingsRepository.findOne({
      where: { id },
      relations: { service: true },
    });
    if (!booking) {
      throw new NotFoundException(`Booking with id "${id}" not found`);
    }
    return booking;
  }

  async updateStatus(id: string, dto: UpdateBookingStatusDto): Promise<Booking> {
    const booking = await this.findOne(id);

    // Business rule: cancelled bookings cannot be marked as completed
    // (nor moved to any other active status).
    if (
      booking.status === BookingStatus.CANCELLED &&
      dto.status !== BookingStatus.CANCELLED
    ) {
      throw new BadRequestException(
        'A cancelled booking cannot be changed to another status',
      );
    }

    // A completed booking is terminal and should not be re-opened.
    if (
      booking.status === BookingStatus.COMPLETED &&
      dto.status !== BookingStatus.COMPLETED
    ) {
      throw new BadRequestException(
        'A completed booking cannot change status',
      );
    }

    booking.status = dto.status;
    return this.bookingsRepository.save(booking);
  }

  async cancel(id: string): Promise<Booking> {
    const booking = await this.findOne(id);

    if (booking.status === BookingStatus.COMPLETED) {
      throw new BadRequestException('A completed booking cannot be cancelled');
    }

    booking.status = BookingStatus.CANCELLED;
    return this.bookingsRepository.save(booking);
  }

  /** Rejects a booking whose date/time has already passed. */
  private assertNotInPast(bookingDate: string, bookingTime: string): void {
    const bookingDateTime = new Date(`${bookingDate}T${bookingTime}:00`);
    if (Number.isNaN(bookingDateTime.getTime())) {
      throw new BadRequestException('Invalid booking date or time');
    }
    if (bookingDateTime.getTime() < Date.now()) {
      throw new BadRequestException('Booking date/time cannot be in the past');
    }
  }

  /** Ensures no other non-cancelled booking occupies the same slot. */
  private async assertSlotAvailable(
    serviceId: string,
    bookingDate: string,
    bookingTime: string,
  ): Promise<void> {
    const clash = await this.bookingsRepository.findOne({
      where: {
        serviceId,
        bookingDate,
        bookingTime,
        status: Not(BookingStatus.CANCELLED),
      },
    });
    if (clash) {
      throw new ConflictException(
        'This service is already booked for the selected date and time',
      );
    }
  }
}
