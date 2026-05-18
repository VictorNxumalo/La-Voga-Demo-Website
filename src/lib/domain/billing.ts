export type BillLine = {
  quantity: number;
  unitPrice: number;
};

export function calculateSubtotal(lines: BillLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
}

export function calculateTotal(
  subtotal: number,
  taxAmount: number,
  discountAmount: number
): number {
  return Math.max(subtotal + taxAmount - discountAmount, 0);
}
