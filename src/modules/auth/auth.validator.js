import { z } from 'zod';

const educationProfileFields = {
  education_level: z.enum(["SSC", "HSC", "SCHOOL"], { required_error: "Education level is required." }),
  education_year: z.coerce.number().int().min(1).max(8),
  education_stream: z.enum(["SCIENCE", "ARTS", "COMMERCE"], { required_error: "Education stream is required." })
};

const validateEducationYear = (education, context) => {
  if (education.education_level !== "SCHOOL" && education.education_year > 2) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["education_year"],
      message: "SSC and HSC classes must use year 1 or 2."
    });
  }
};

export const AuthValidator = {
  registerSchema: z.object({
    body: z.object({
      username: z.string().trim().min(3, "Username must contain 3 characters."),
      email: z.string().trim().toLowerCase().email("Invalid email address."),
      password: z.string().trim().min(8, "Password must contain at least 8 characters."),
      ...educationProfileFields
    }).superRefine(validateEducationYear)
  }),
  loginSchema: z.object({
    body: z.object({
      email: z.string().trim().toLowerCase().email("Invalid email address."),
      password: z.string().trim().min(4, "Invalid password.") // Kept at 4 so legacy users can still log in
    })
  }),
  resetPasswordSchema: z.object({
    params: z.object({
      token: z.string().trim().length(64, "Invalid token format.").regex(/^[a-f0-9]+$/, "Invalid token format.")
    }),
    body: z.object({
      password: z.string().trim().min(8, "Password must be at least 8 characters long.").max(100, "Password is too long.")
    })
  }),
  verifyEmailSchema: z.object({
    params: z.object({
      token: z.string().trim().length(64, "Invalid token format.").regex(/^[a-f0-9]+$/, "Invalid token format.")
    }),
  }),
  forgotPasswordSchema: z.object({
    body: z.object({
      email: z.string().trim().toLowerCase().email("Invalid email address."),
    })
  }),
  changePasswordSchema: z.object({
    body: z.object({
      currentPassword: z.string().trim().min(4, "Password must be at least 4 characters long.").max(100, "Password is too long."),
      newPassword: z.string().trim().min(8, "Password must be at least 8 characters long.").max(100, "Password is too long.")
    })
  }),
  emailSchema: z.object({
    body: z.object({
      email: z.string().trim().toLowerCase().email("Invalid email address.")
    })
  }),
  setPasswordSchema: z.object({
    body: z.object({
      token: z.string().trim().min(1, "Setup token is required."),
      password: z.string().trim().min(8, "Password must be at least 8 characters long.").max(100, "Password is too long."),
      ...educationProfileFields
    }).superRefine(validateEducationYear)
  }),
};