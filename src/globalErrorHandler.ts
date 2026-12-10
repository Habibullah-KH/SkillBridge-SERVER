import type { NextFunction, Request, Response } from "express";
import { Prisma } from "../generated/prisma/client.js";

export class AppError extends Error {
  statusCode: number;
  details?: unknown;

  constructor(statusCode: number, message: string, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  let statusCode = 500;
  let errorMessage = "Internal Server Error";
  let errorDetails: unknown =
    process.env.NODE_ENV === "production" ? undefined : err;

  // Custom application errors (e.g., 400, 401, 403, 404, 409)
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    errorMessage = err.message;
    errorDetails =
      process.env.NODE_ENV === "production"
        ? undefined
        : (err.details ?? err.message);
  }

  // PrismaClientValidationError (invalid input types / missing required fields in query)
  else if (err instanceof Prisma.PrismaClientValidationError) {
    statusCode = 400;
    errorMessage = "Missing or invalid field in request data.";
  }

  // PrismaClientKnownRequestError
  else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case "P2002": {
        const target = err.meta?.target as string[] | string | undefined;
        const fields = Array.isArray(target) ? target.join(", ") : target;
        statusCode = 409;
        errorMessage = fields
          ? `A record with this ${fields} already exists.`
          : "A record with this value already exists.";
        break;
      }
      case "P2003":
        statusCode = 400;
        errorMessage =
          "The related record does not exist, or this record is still referenced by another record.";
        break;
      case "P2025":
        statusCode = 404;
        errorMessage =
          "The record you are trying to update, delete, or connect to was not found.";
        break;
      case "P2000":
        statusCode = 400;
        errorMessage = "One of the provided values is too long for its field.";
        break;
      case "P2011":
        statusCode = 400;
        errorMessage = "A required field cannot be null.";
        break;
      case "P2012":
        statusCode = 400;
        errorMessage = "A required value is missing.";
        break;
      case "P2014":
        statusCode = 400;
        errorMessage =
          "This change would break a required relation between records.";
        break;
      case "P2021":
        statusCode = 500;
        errorMessage =
          "Database table does not exist. Please check your migrations.";
        break;
      case "P2022":
        statusCode = 500;
        errorMessage =
          "Database column does not exist. Please check your schema and migrations.";
        break;
      case "P2024":
        statusCode = 503;
        errorMessage =
          "Database connection pool timed out. Please try again shortly.";
        break;
      case "P2034":
        statusCode = 409;
        errorMessage =
          "The operation conflicted with another request. Please try again.";
        break;
      default:
        statusCode = 500;
        errorMessage = "A database error occurred.";
    }
  }

  else if (err instanceof Prisma.PrismaClientUnknownRequestError) {
    statusCode = 500;
    errorMessage = "An unexpected error occurred during query execution.";
  }

  else if (err instanceof Prisma.PrismaClientRustPanicError) {
    statusCode = 500;
    errorMessage =
      "We encountered a temporary problem on our servers. Please try again shortly.";
  }

  else if (err instanceof Prisma.PrismaClientInitializationError) {
    switch (err.errorCode) {
      case "P1000":
        statusCode = 401;
        errorMessage =
          "Authentication failed against database server. Please check your credentials.";
        break;
      case "P1001":
        statusCode = 503;
        errorMessage =
          "Cannot reach database server. Please ensure the database is running and accessible.";
        break;
      case "P1002":
      case "P1008":
        statusCode = 504;
        errorMessage = "Database operation timed out. Please try again later.";
        break;
      case "P1003":
        statusCode = 500;
        errorMessage =
          "Database does not exist at the specified path or host.";
        break;
      case "P1017":
        statusCode = 503;
        errorMessage = "Database server has closed the connection.";
        break;
      default:
        statusCode = 500;
        errorMessage =
          err.message || "Failed to initialize database connection.";
        break;
    }
  }

  return res.status(statusCode).json({
    success: false,
    message: errorMessage,
    ...(errorDetails !== undefined ? { error: errorDetails } : {}),
  });
}

export default errorHandler;