export class PaginationMeta {
  totalItems: number;

  itemsPerPage: number;

  currentPage: number;

  totalPages: number;

  hasNextPage: boolean;

  hasPreviousPage: boolean;
}

export class PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;

  constructor(data: T[], totalItems: number, page: number, limit: number) {
    const totalPages = Math.ceil(totalItems / limit) || 0;
    this.data = data;
    this.meta = {
      totalItems,
      itemsPerPage: limit,
      currentPage: page,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    };
  }
}
