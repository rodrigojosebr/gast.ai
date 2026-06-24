import crypto from "crypto";

export function centsToBRL(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function newEventId(): string {
  return crypto.randomUUID();
}
