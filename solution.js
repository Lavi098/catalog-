// Lagrange interpolation at x = 0 using exact BigInt rationals.
// Outputs the secret as an integer BigInt.

function parseBaseToBigInt(valueStr, base) {
  const s = valueStr.toLowerCase();
  const b = BigInt(base);
  let acc = 0n;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    let digit;
    if (ch >= "0" && ch <= "9") digit = BigInt(ch.charCodeAt(0) - 48);
    else digit = BigInt(ch.charCodeAt(0) - 87); // a->10, b->11, ...
    if (digit < 0n || digit >= b) {
      throw new Error("Digit " + ch + " out of range for base " + base);
    }
    acc = acc * b + digit;
  }
  return acc;
}

function gcdBigInt(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b !== 0n) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a;
}

function makeRat(num, den) {
  if (den === 0n) throw new Error("Zero denominator");
  // normalize sign to denominator positive
  if (den < 0n) {
    num = -num;
    den = -den;
  }
  if (num === 0n) return { num: 0n, den: 1n };
  const g = gcdBigInt(num, den);
  return { num: num / g, den: den / g };
}

function addRat(a, b) {
  return makeRat(a.num * b.den + b.num * a.den, a.den * b.den);
}

function mulRat(a, b) {
  return makeRat(a.num * b.num, a.den * b.den);
}

function lagrangeAtZero(shares) {
  // shares: array of {x: BigInt, y: BigInt}
  let sum = makeRat(0n, 1n);
  for (let i = 0; i < shares.length; i++) {
    const xi = shares[i].x;
    const yi = shares[i].y;
    // basis Li(0) = product over j!=i of (0 - xj) / (xi - xj)
    let basis = makeRat(1n, 1n);
    for (let j = 0; j < shares.length; j++) {
      if (i === j) continue;
      const xj = shares[j].x;
      const num = -xj;             // (0 - xj)
      const den = xi - xj;         // (xi - xj)
      basis = mulRat(basis, makeRat(num, den));
    }
    const term = makeRat(yi, 1n);
    sum = addRat(sum, mulRat(term, basis));
  }
  if (sum.den !== 1n) {
    throw new Error("Result is not an integer: " + sum.num + "/" + sum.den);
  }
  return sum.num;
}

function reconstructSecret(obj) {
  const k = Number(obj.keys.k);
  // collect shares as {x:BigInt, y:BigInt}
  const shares = [];
  for (const key of Object.keys(obj)) {
    if (key === "keys") continue;
    const x = BigInt(key);
    const base = Number(obj[key].base);
    const valStr = obj[key].value;
    const y = parseBaseToBigInt(valStr, base);
    shares.push({ x, y });
  }
  // sort by x and take first k shares
  shares.sort((a, b) => (a.x < b.x ? -1 : a.x > b.x ? 1 : 0));
  const subset = shares.slice(0, k);
  return lagrangeAtZero(subset);
}

// Testcases
const test1 = {
  keys: { n: 4, k: 3 },
  1: { base: "10", value: "4" },
  2: { base: "2", value: "111" },
  3: { base: "10", value: "12" },
  6: { base: "4", value: "213" }
};

const test2 = {
  keys: { n: 10, k: 7 },
  1: { base: "6", value: "13444211440455345511" },
  2: { base: "15", value: "aed7015a346d635" },
  3: { base: "15", value: "6aeeb69631c227c" },
  4: { base: "16", value: "e1b5e05623d881f" },
  5: { base: "8", value: "316034514573652620673" },
  6: { base: "3", value: "2122212201122002221120200210011020220200" },
  7: { base: "3", value: "20120221122211000100210021102001201112121" },
  8: { base: "6", value: "20220554335330240002224253" },
  9: { base: "12", value: "45153788322a1255483" },
  10: { base: "7", value: "1101613130313526312514143" }
};

console.log(reconstructSecret(test1).toString()); // 3
console.log( reconstructSecret(test2).toString()); // 3
