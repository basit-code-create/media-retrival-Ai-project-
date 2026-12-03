import API from "../api";

export const signupApi = (data) => API.post("/auth/signup", data);

export const verifyEmailApi = (data) => API.post("/auth/verify-email", data);

export const resendOTPApi = (data) => API.post("/auth/resend-otp", data);

export const loginApi = (data) => API.post("/auth/login", data);

export const forgotPasswordApi = (data) =>
  API.post("/auth/forgot-password", data);

export const verifyResetOTPApi = (data) =>
  API.post("/auth/verify-reset-otp", data);

export const resetPasswordApi = (data) =>
  API.post("/auth/reset-password", data);

export const getMeApi = () => API.get("/auth/me");
