import { AppError } from "@/lib/errors";

export class CoffeeLogNotFoundError extends AppError {
  constructor(id?: string) {
    super(
      id ? `Coffee log ${id} not found` : "No coffee logs found",
      "COFFEE_LOG_NOT_FOUND",
    );
    this.name = "CoffeeLogNotFoundError";
  }
}

export class CoffeeLogReadError extends AppError {
  constructor(cause: string) {
    super(`Failed to read coffee logs: ${cause}`, "COFFEE_LOG_READ");
    this.name = "CoffeeLogReadError";
  }
}

export class CoffeeLogWriteError extends AppError {
  constructor(cause: string) {
    super(`Failed to write coffee log: ${cause}`, "COFFEE_LOG_WRITE");
    this.name = "CoffeeLogWriteError";
  }
}

export class BeanNotFoundError extends AppError {
  constructor(id?: string) {
    super(id ? `Bean ${id} not found` : "No beans found", "BEAN_NOT_FOUND");
    this.name = "BeanNotFoundError";
  }
}

export class BeanReadError extends AppError {
  constructor(cause: string) {
    super(`Failed to read beans: ${cause}`, "BEAN_READ");
    this.name = "BeanReadError";
  }
}

export class BeanWriteError extends AppError {
  constructor(cause: string) {
    super(`Failed to write bean: ${cause}`, "BEAN_WRITE");
    this.name = "BeanWriteError";
  }
}
