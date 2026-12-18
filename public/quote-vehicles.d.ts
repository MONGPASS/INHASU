export interface QuoteVehicle {
  name: string;
  seats: string;
  luggage: string;
  description: string;
  photos: string[];
  comfort?: number | string;
  /** 몽골리아 은하수 기본 차량 */
  standard?: boolean;
  recommendFor?: string;
  recommendPlaces?: string;
}
export function loadQuoteVehicles(signal?: AbortSignal): Promise<QuoteVehicle[]>;
export function sortQuoteVehiclesBySeats(vehicles: QuoteVehicle[]): QuoteVehicle[];
export function quoteVehicleCards(vehicles: QuoteVehicle[], quoteModel?: string): string;
export function quoteVehicleComfort(value: unknown): number;
