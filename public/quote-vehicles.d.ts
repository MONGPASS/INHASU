export interface QuoteVehicle {
  name: string;
  seats: string;
  luggage: string;
  description: string;
  photos: string[];
  comfort?: number | string;
  recommendFor?: string;
  recommendPlaces?: string;
}
export function loadQuoteVehicles(signal?: AbortSignal): Promise<QuoteVehicle[]>;
export function sortQuoteVehiclesBySeats(vehicles: QuoteVehicle[]): QuoteVehicle[];
export function quoteVehicleCards(vehicles: QuoteVehicle[], quoteModel?: string): string;
export function quoteVehicleComfort(value: unknown): number;
