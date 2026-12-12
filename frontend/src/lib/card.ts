/** Mock card checks. This is a demo, so only well-known test numbers are accepted. */

const TEST_CARDS = new Set(["4242424242424242", "5555555555554444", "378282246310005"]);

const digitsOf = (text: string): string => text.replace(/\D/g, "");

/** Luhn: double every second digit from the right; the digit sum must end in 0. */
export function passesLuhn(number: string): boolean {
  const digits = digitsOf(number);
  if (digits.length < 13) return false;
  const sum = [...digits].reverse().reduce((total, char, index) => {
    const value = Number(char) * (index % 2 === 1 ? 2 : 1);
    return total + (value > 9 ? value - 9 : value);
  }, 0);
  return sum % 10 === 0;
}

export interface CardForm {
  number: string;
  expiry: string; // MM/YY
  cvv: string;
  postcode: string;
}

export type CardErrors = Partial<Record<keyof CardForm, string>>;

export function checkCard(card: CardForm, today = new Date()): CardErrors {
  const errors: CardErrors = {};
  if (!passesLuhn(card.number)) errors.number = "Check the card number.";
  else if (!TEST_CARDS.has(digitsOf(card.number))) errors.number = "Only test cards work here. Use 4242 4242 4242 4242.";
  const [, month, year] = card.expiry.match(/^(0[1-9]|1[0-2])\/(\d{2})$/) ?? [];
  if (!month) errors.expiry = "Use MM/YY.";
  else if (new Date(2000 + Number(year), Number(month)) <= today) errors.expiry = "This card has expired.";
  if (!/^\d{3,4}$/.test(card.cvv)) errors.cvv = "Enter 3 or 4 digits.";
  if (!/^[\w -]{3,10}$/.test(card.postcode)) errors.postcode = "Enter a postcode.";
  return errors;
}

export const lastFour = (number: string): string => digitsOf(number).slice(-4);

export const groupDigits = (text: string): string =>
  digitsOf(text).slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");

export const groupExpiry = (text: string): string =>
  digitsOf(text).slice(0, 4).replace(/^(\d{2})(\d)/, "$1/$2");
