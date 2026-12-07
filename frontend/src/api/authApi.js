import axiosClient from "./axiosClient";

// POST /api/v1/user/signup  ->  201 { message, user }
export const signupRequest = async ({ username, email, password }) => {
  const { data } = await axiosClient.post("/user/signup", {
    username,
    email,
    password,
  });

  return data;
};

// POST /api/v1/user/login  ->  200 { message, token, user }
// The backend accepts either a username or an email (not both),
// so we decide which one the user typed.
export const loginRequest = async ({ identifier, password }) => {
  const trimmed = identifier.trim();
  const credentials = trimmed.includes("@")
    ? { email: trimmed, password }
    : { username: trimmed, password };

  const { data } = await axiosClient.post("/user/login", credentials);
  return data;
};
