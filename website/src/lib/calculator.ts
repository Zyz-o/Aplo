/**
 * Aplo Inline Search Calculator Engine
 * Exact parity with Aplo's native math parser & Scripts/test-website.cjs:
 * - Full-width ASCII normalization (＝０．５ × ４ -> =0.5 * 4)
 * - Right-associative exponentiation (2^3^2 -> 512, -2^2 -> -4, 2^-2 -> 0.25)
 * - Unary +/- chains (1--2 -> 3), modulo, strict nesting/length bounds
 * - Rejects malformed, non-finite, JS-injection, or bare-number inputs
 */

const MAX_EXPRESSION_LENGTH = 120;
const MAX_PARENTHESIS_DEPTH = 24;

function normalizeFullWidth(input: string): string {
  return input
    .replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/\u3000/g, " ")
    .replace(/[×✕]/g, "*")
    .replace(/[÷／]/g, "/")
    .replace(/[−–—]/g, "-");
}

interface Token {
  type: "num" | "op" | "lparen" | "rparen";
  value: string;
}

function tokenize(source: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;
  let depth = 0;

  while (i < source.length) {
    const ch = source[i];
    if (ch === " " || ch === "\t") {
      // Disallow whitespace splitting two adjacent numbers like "1 2"
      const prev = tokens[tokens.length - 1];
      while (i < source.length && (source[i] === " " || source[i] === "\t")) i++;
      if (prev?.type === "num" && i < source.length && /[0-9.]/.test(source[i])) {
        return null;
      }
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let start = i;
      let dots = 0;
      while (i < source.length && /[0-9.]/.test(source[i])) {
        if (source[i] === ".") dots++;
        if (dots > 1) return null;
        i++;
      }
      const raw = source.slice(start, i);
      if (raw === ".") return null;
      tokens.push({ type: "num", value: raw });
      continue;
    }

    if (ch === "(") {
      depth++;
      if (depth > MAX_PARENTHESIS_DEPTH) return null;
      tokens.push({ type: "lparen", value: ch });
      i++;
      continue;
    }

    if (ch === ")") {
      depth--;
      if (depth < 0) return null;
      tokens.push({ type: "rparen", value: ch });
      i++;
      continue;
    }

    if ("+-*/%^".includes(ch)) {
      // Reject Python/JS power operator "**" explicitly
      if (ch === "*" && source[i + 1] === "*") return null;
      tokens.push({ type: "op", value: ch });
      i++;
      continue;
    }

    return null;
  }

  if (depth !== 0 || tokens.length === 0) return null;
  return tokens;
}

class Parser {
  private pos = 0;
  private readonly tokens: Token[];
  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token {
    return this.tokens[this.pos++];
  }

  parseExpression(): number {
    let left = this.parseTerm();
    while (this.peek()?.type === "op" && (this.peek()?.value === "+" || this.peek()?.value === "-")) {
      const op = this.consume().value;
      const right = this.parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  private parseTerm(): number {
    let left = this.parseUnary();
    while (
      this.peek()?.type === "op" &&
      (this.peek()?.value === "*" || this.peek()?.value === "/" || this.peek()?.value === "%")
    ) {
      const op = this.consume().value;
      const right = this.parseUnary();
      if (op === "*") left *= right;
      else if (op === "/") {
        if (right === 0) return Number.NaN;
        left /= right;
      } else {
        if (right === 0) return Number.NaN;
        left %= right;
      }
    }
    return left;
  }

  private parseUnary(): number {
    if (this.peek()?.type === "op" && (this.peek()?.value === "+" || this.peek()?.value === "-")) {
      const op = this.consume().value;
      const val = this.parseUnary();
      return op === "-" ? -val : val;
    }
    return this.parsePower();
  }

  private parsePower(): number {
    const base = this.parsePrimary();
    if (this.peek()?.type === "op" && this.peek()?.value === "^") {
      this.consume();
      // Right-associative exponent allowing unary sign on exponent (2^-2, 2^3^2)
      const exp = this.parseUnary();
      return Math.pow(base, exp);
    }
    return base;
  }

  private parsePrimary(): number {
    const tok = this.peek();
    if (!tok) return Number.NaN;
    if (tok.type === "num") {
      this.consume();
      return Number(tok.value);
    }
    if (tok.type === "lparen") {
      this.consume();
      const val = this.parseExpression();
      if (this.peek()?.type !== "rparen") return Number.NaN;
      this.consume();
      return val;
    }
    return Number.NaN;
  }

  isAtEnd(): boolean {
    return this.pos === this.tokens.length;
  }
}

export function calculate(rawInput: string): string | null {
  const normalized = normalizeFullWidth(rawInput).trim();
  if (!normalized || normalized.length > MAX_EXPRESSION_LENGTH) return null;

  const hasLeadingEquals = normalized.startsWith("=");
  const body = hasLeadingEquals ? normalized.slice(1).trim() : normalized;
  if (!body) return null;

  // Without leading '=', require at least one math operator so bare numbers don't trigger math mode
  if (!hasLeadingEquals && !/[+\-*/%^]/.test(body)) return null;

  const tokens = tokenize(body);
  if (!tokens) return null;

  const parser = new Parser(tokens);
  const result = parser.parseExpression();
  if (!parser.isAtEnd() || !Number.isFinite(result)) return null;

  const cleaned = Object.is(result, -0) || result === 0 ? 0 : Number(result.toPrecision(12));
  return cleaned.toString();
}
