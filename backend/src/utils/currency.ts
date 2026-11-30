/**
 * Formats Indian Rupee (INR) into human-readable Lakhs and Crores
 * Handles number, string, bigint, and Prisma Decimal objects
 */
export function formatInrToLakhsCrores(amount: any): string {
  if (amount === null || amount === undefined) return '₹0';
  const num = typeof amount === 'bigint' ? Number(amount) : Number(amount.toString ? amount.toString() : amount);
  if (isNaN(num)) return '₹0';

  if (num >= 10000000) {
    const cr = num / 10000000;
    return `₹${cr.toFixed(2).replace(/\.00$/, '')} Cr`;
  } else if (num >= 100000) {
    const lakhs = num / 100000;
    return `₹${lakhs.toFixed(2).replace(/\.00$/, '')} Lakhs`;
  } else if (num >= 1000) {
    return `₹${num.toLocaleString('en-IN')}`;
  }
  return `₹${num}`;
}

export function formatInrStandard(amount: any): string {
  if (amount === null || amount === undefined) return '₹0';
  const num = typeof amount === 'bigint' ? Number(amount) : Number(amount.toString ? amount.toString() : amount);
  return `₹${num.toLocaleString('en-IN')}`;
}
