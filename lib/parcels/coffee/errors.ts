import { AppError } from "@/lib/errors";

export class CoffeeLogNotFoundError extends AppError {
  constructor(id?: string) {
    super(
      id ? `coffee log ${id} not found` : "no coffee logs found",
      "COFFEE_LOG_NOT_FOUND",
    );
    this.name = "CoffeeLogNotFoundError";
  }
}

export class CoffeeLogReadError extends AppError {
  constructor(cause: string) {
    super(`failed to read coffee logs: ${cause}`, "COFFEE_LOG_READ");
    this.name = "CoffeeLogReadError";
  }
}

export class CoffeeLogWriteError extends AppError {
  constructor(cause: string) {
    super(`failed to write coffee log: ${cause}`, "COFFEE_LOG_WRITE");
    this.name = "CoffeeLogWriteError";
  }
}

export class BeanNotFoundError extends AppError {
  constructor(id?: string) {
    super(id ? `bean ${id} not found` : "no beans found", "BEAN_NOT_FOUND");
    this.name = "BeanNotFoundError";
  }
}

export class BeanReadError extends AppError {
  constructor(cause: string) {
    super(`failed to read beans: ${cause}`, "BEAN_READ");
    this.name = "BeanReadError";
  }
}

export class BeanWriteError extends AppError {
  constructor(cause: string) {
    super(`failed to write bean: ${cause}`, "BEAN_WRITE");
    this.name = "BeanWriteError";
  }
}

export class BeanExistsError extends AppError {
  constructor() {
    super(
      "you already have this bean (same name, roaster and roast)",
      "BEAN_EXISTS",
    );
    this.name = "BeanExistsError";
  }
}

// Saving a brew whose bean was deleted after the form loaded
export class BeanDeletedError extends AppError {
  constructor() {
    super("this bean was deleted. pick another", "BEAN_DELETED");
    this.name = "BeanDeletedError";
  }
}

export class BeanInUseError extends AppError {
  constructor() {
    super("this bean has brews, so it can't be deleted", "BEAN_IN_USE");
    this.name = "BeanInUseError";
  }
}
