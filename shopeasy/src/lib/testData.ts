/** Random synthetic payer details for the demo form. Nothing here is real. */

const FIRST = ["Aarav", "Priya", "Ramesh", "Ananya", "Vikram", "Meera", "Arjun", "Divya", "Karthik", "Sneha"];
const LAST = ["Sharma", "Patel", "Kumar", "Singh", "Verma", "Iyer", "Nair", "Reddy", "Gupta", "Das"];
const BANKS = ["sbi", "hdfc", "icici", "axis", "pnb"];

const rand = (n: number) => Math.floor(Math.random() * n);
const pick = <T,>(list: T[]) => list[rand(list.length)];

/** A random 16-digit number that passes the Luhn check. */
function testCardNumber(): string {
  const digits = [4, ...Array.from({ length: 14 }, () => rand(10))];
  const sum = digits.reduce((total, d, i) => {
    const v = i % 2 === 0 ? d * 2 : d;
    return total + (v > 9 ? v - 9 : v);
  }, 0);
  digits.push((10 - (sum % 10)) % 10);
  return digits.join("").replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function randomTestPayer() {
  const first = pick(FIRST);
  const year = (new Date().getFullYear() + 1 + rand(4)) % 100;
  return {
    name: `${first} ${pick(LAST)}`,
    cardNumber: testCardNumber(),
    expiry: `${String(1 + rand(12)).padStart(2, "0")}/${String(year).padStart(2, "0")}`,
    cvv: String(rand(1000)).padStart(3, "0"),
    upiId: `${first.toLowerCase()}@${pick(BANKS)}`,
  };
}
