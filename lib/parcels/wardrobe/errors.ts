import { AppError } from "@/lib/errors";

export class ClothingReadError extends AppError {
  constructor(cause: string) {
    super(`failed to read clothes: ${cause}`, "CLOTHING_READ");
    this.name = "ClothingReadError";
  }
}

export class ClothingWriteError extends AppError {
  constructor(cause: string) {
    super(`failed to save clothes: ${cause}`, "CLOTHING_WRITE");
    this.name = "ClothingWriteError";
  }
}

// Saving a piece that was deleted in another tab
export class ClothingNotFoundError extends AppError {
  constructor() {
    super("this item was deleted", "CLOTHING_NOT_FOUND");
    this.name = "ClothingNotFoundError";
  }
}
