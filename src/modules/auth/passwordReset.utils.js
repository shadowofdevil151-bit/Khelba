export const hasPasswordCredential = (user) =>
    typeof user?.password === "string" && user.password.length > 0;
