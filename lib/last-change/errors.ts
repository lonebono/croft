import { AppError } from "@/lib/errors";

export class LastChangeReadError extends AppError {
  constructor(cause: string) {
    super(`failed to read the last change: ${cause}`, "LAST_CHANGE_READ");
    this.name = "LastChangeReadError";
  }
}

export class LastChangeWriteError extends AppError {
  constructor(cause: string) {
    super(`failed to record the last change: ${cause}`, "LAST_CHANGE_WRITE");
    this.name = "LastChangeWriteError";
  }
}
