export type GiftType = 'ITEM' | 'VALOR';

export const MAX_CASH_VALUE_CENTS = 99_999_999; // R$ 999.999,99

export function formatBrlDigits(cents: number): string {
  const safe = Math.max(0, Math.min(MAX_CASH_VALUE_CENTS, Math.trunc(cents)));
  const reais = Math.floor(safe / 100);
  const centavos = String(safe % 100).padStart(2, '0');
  const reaisFormatted = reais.toLocaleString('pt-BR');
  return `${reaisFormatted},${centavos}`;
}

export function formatBrlCurrency(cents: number): string {
  return `R$ ${formatBrlDigits(cents)}`;
}

export function parseBrlMaskInput(rawValue: string): {
  cents: number;
  displayValue: string;
} {
  const digitsOnly = rawValue.replace(/\D/g, '').slice(0, 8);
  if (!digitsOnly) {
    return { cents: 0, displayValue: '' };
  }
  const cents = Math.min(MAX_CASH_VALUE_CENTS, Number.parseInt(digitsOnly, 10) || 0);
  if (cents <= 0) {
    return { cents: 0, displayValue: '' };
  }
  return {
    cents,
    displayValue: formatBrlCurrency(cents),
  };
}

export function buildCashGiftName(cents: number): string {
  return `PIX de ${formatBrlCurrency(cents)}`;
}
