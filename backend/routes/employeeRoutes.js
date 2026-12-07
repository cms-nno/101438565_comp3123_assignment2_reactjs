const express = require("express");

const authenticateToken = require("../middleware/auth");
const { uploadProfilePicture } = require("../middleware/upload");
const {
  checkValidation,
  checkBodyObject,
  checkAllowedFields,
  validateEmployee,
  validateEmployeeUpdate,
  validateEmployeeId,
  validateDeleteId,
  validateSearch,
} = require("../validators/employeeValidators");

const {
  listEmployees,
  searchEmployees,
  createEmployee,
  getEmployee,
  updateEmployee,
  deleteEmployee,
  requireOwnedEmployee,
  uploadEmployeePicture,
  deleteEmployeePicture,
} = require("../controllers/employeeController");

const router = express.Router();

// All employee endpoints require a valid JWT.
router.use(authenticateToken);

router.get("/employees", listEmployees);

// Must be registered before "/employees/:eid", otherwise Express would
// treat the word "search" as an employee ID.
router.get("/employees/search", validateSearch, checkValidation, searchEmployees);

router.post(
  "/employees",
  checkBodyObject,
  checkAllowedFields,
  validateEmployee,
  checkValidation,
  createEmployee
);

router.get(
  "/employees/:eid",
  validateEmployeeId,
  checkValidation,
  getEmployee
);

router.put(
  "/employees/:eid",
  checkBodyObject,
  checkAllowedFields,
  validateEmployeeUpdate,
  checkValidation,
  validateEmployeeId,
  checkValidation,
  updateEmployee
);

router.delete(
  "/employees",
  validateDeleteId,
  checkValidation,
  deleteEmployee
);

// Profile picture upload (multipart/form-data, field "profile_picture").
// Order matters: JWT check (above) -> valid ID -> caller owns the employee
// -> only then does Multer write the file to disk.
router.post(
  "/employees/:eid/picture",
  validateEmployeeId,
  checkValidation,
  requireOwnedEmployee,
  uploadProfilePicture,
  uploadEmployeePicture
);

router.delete(
  "/employees/:eid/picture",
  validateEmployeeId,
  checkValidation,
  requireOwnedEmployee,
  deleteEmployeePicture
);

module.exports = router;
