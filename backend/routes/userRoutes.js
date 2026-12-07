const express = require("express");

const { signup, login } = require("../controllers/userController");
const {
  checkValidation,
  validateRequestBody,
  validateSignup,
  validateLogin,
} = require("../validators/userValidators");

const router = express.Router();

// POST /api/v1/user/signup
router.post("/signup", validateRequestBody, validateSignup, checkValidation, signup);

// POST /api/v1/user/login
router.post("/login", validateRequestBody, validateLogin, checkValidation, login);

module.exports = router;
