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

export class OutfitReadError extends AppError {
  constructor(cause: string) {
    super(`failed to read outfits: ${cause}`, "OUTFIT_READ");
    this.name = "OutfitReadError";
  }
}

export class OutfitWriteError extends AppError {
  constructor(cause: string) {
    super(`failed to save outfits: ${cause}`, "OUTFIT_WRITE");
    this.name = "OutfitWriteError";
  }
}

// The message is shown to me; the cause is only for the server log
export class StylistError extends AppError {
  constructor(message: string, cause?: unknown) {
    super(message, "STYLIST", cause);
    this.name = "StylistError";
  }
}
