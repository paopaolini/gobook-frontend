/** Contratos de API-005 a API-009 expuestos por el BFF. */

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface Author {
  id: string;
  name: string;
}

export interface Genre {
  id: string;
  name: string;
  description: string | null;
}

export interface Book {
  id: string;
  title: string;
  originalPublicationYear: number | null;
  authors: Author[];
  genres: Genre[];
}

export interface Edition {
  id: string;
  isbn: string | null;
  publisher: string | null;
  language: string | null;
  pageCount: number | null;
  coverUrl: string | null;
  publicationDateText: string | null;
}

export interface BookDetail {
  id: string;
  title: string;
  synopsis: string | null;
  originalPublicationYear: number | null;
  authors: Author[];
  genres: Genre[];
  editions: Edition[];
  externalIdentifiers: { provider: string; externalId: string }[];
  /** Valoración real agregada por el BFF desde Reading Service. */
  averageRating: number | null;
  reviewCount: number | null;
  /** false si Reading Service no respondió; true con reviewCount 0 si no hay reseñas. */
  ratingAvailable?: boolean;
}

export interface ExternalBook {
  bookId: string | null;
  provider: string;
  externalId: string;
  title: string;
  authors: { name: string }[];
  originalPublicationYear: number | null;
  coverUrl: string | null;
  imported: boolean;
}

export interface BookSearchResponse {
  local: PageResponse<Book>;
  external: {
    available: boolean;
    content: ExternalBook[];
    page: number;
    size: number;
    totalElements: number;
  };
}

export interface ResolveBookResponse {
  bookId: string;
  provider: string;
  externalId: string;
  created: boolean;
}
