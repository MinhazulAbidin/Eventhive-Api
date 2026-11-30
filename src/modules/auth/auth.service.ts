import { AppError } from "../../errors/app-errors";
import { authRepository } from "./auth.repository";
import { jwtHelpers } from "../../utils/jwt-helper";
import { passwordHelper } from "../../utils/passwordHelper";
import type { IUser } from "./auth.interface";

const signUpIntoDb = async (payload: IUser) => {
  if (!payload || typeof payload !== "object") {
    throw new AppError("Request body is required", 400);
  }

  const { name, email, password, role } = payload;
  if (
    typeof name !== "string" ||
    !name.trim() ||
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    throw new AppError("Name, email and password are required", 400);
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(email.trim())) {
    throw new AppError("Invalid email format", 400);
  }

  if (role !== undefined && role !== "attendee" && role !== "organizer") {
    throw new AppError("Role must be either attendee or organizer", 400);
  }

  const hashPass = passwordHelper.hashPass(password);

  const result = await authRepository.createUser(
    name.trim(),
    email.trim(),
    hashPass,
    role ?? "attendee",
  );

  return result;
};

const loginUser = async (email: string, password: string) => {
  if (
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    !password 
  ) {
    throw new AppError("Request body is required", 400);
  }

  if (
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    throw new AppError("Email and password are required", 400);
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(email.trim())) {
    throw new AppError("Invalid email format", 400);
  }

  const user = await authRepository.findUserByEmail(email);

  if (!user || !passwordHelper.comparePassword(user.password, password)) {
    throw new AppError("Invalid email or password", 401);
  }

  const tokenPayload = { id: user.id, role: user.role };
  const genarateTokentoken = jwtHelpers.tokenGenerate(tokenPayload);
  const token = `Bearer ${genarateTokentoken}`;

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const authService = {
  signUpIntoDb,
  loginUser,
};
